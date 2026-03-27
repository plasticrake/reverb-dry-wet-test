import { useCallback, useEffect, useRef, useState } from "react";
import { View } from "react-native";
import Slider from "@react-native-community/slider";
import { SafeAreaView } from "react-native-safe-area-context";
import { audioContext } from "../singletons";
import type {
	AudioBuffer,
	AudioBufferSourceNode,
	AudioContext,
	ConvolverNode,
	GainNode,
} from "react-native-audio-api";

function makeReverbCurve(duration: number, context: AudioContext): AudioBuffer {
	const length = Math.floor(context.sampleRate * duration);
	const impulse = context.createBuffer(2, length, context.sampleRate);
	for (let channel = 0; channel < impulse.numberOfChannels; channel++) {
		const impulseData = impulse.getChannelData(channel);
		for (let i = 0; i < length; i++) {
			impulseData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2);
		}
	}
	return impulse;
}

export default function AudioTest({
	arrayBuffer,
}: {
	arrayBuffer: ArrayBuffer | null;
}) {
	const [reverbWet, setReverbWetState] = useState(0.5);

	const sourceRef = useRef<AudioBufferSourceNode | null>(null);
	const audioBufferRef = useRef<AudioBuffer | null>(null);
	const convolverNodeRef = useRef<ConvolverNode | null>(null);
	const wetGainRef = useRef<GainNode | null>(null);
	const dryGainRef = useRef<GainNode | null>(null);
	const reverbWetRef = useRef(0.5);

	useEffect(() => {
		if (!arrayBuffer) return;

		void (async () => {
			audioBufferRef.current = await audioContext.decodeAudioData(arrayBuffer);

			sourceRef.current = audioContext.createBufferSource({
				pitchCorrection: false,
			});
			sourceRef.current.buffer = audioBufferRef.current;

			dryGainRef.current = audioContext.createGain();
			dryGainRef.current.gain.value = 1 - reverbWetRef.current;

			wetGainRef.current = audioContext.createGain();
			wetGainRef.current.gain.value = reverbWetRef.current;

			convolverNodeRef.current = audioContext.createConvolver();
			convolverNodeRef.current.buffer = makeReverbCurve(0.7, audioContext);

			// Routing: source →\-→             dryGain → destination
			//                   \→ convolver → wetGain → destination
			sourceRef.current
				.connect(dryGainRef.current)
				.connect(audioContext.destination);

			sourceRef.current
				.connect(convolverNodeRef.current)
				.connect(wetGainRef.current)
				.connect(audioContext.destination);

			sourceRef.current.start(audioContext.currentTime);
		})();

		return () => {
			sourceRef?.current?.stop();
			sourceRef.current = null;
			audioBufferRef.current = null;
			convolverNodeRef.current = null;
			wetGainRef.current = null;
			dryGainRef.current = null;
		};
	}, [arrayBuffer]);

	const setReverbWet = useCallback((wet: number) => {
		reverbWetRef.current = wet;
		setReverbWetState(wet);
		if (wetGainRef.current && dryGainRef.current) {
			wetGainRef.current.gain.setTargetAtTime(
				wet,
				audioContext.currentTime,
				0.01,
			);
			dryGainRef.current.gain.setTargetAtTime(
				1 - wet,
				audioContext.currentTime,
				0.01,
			);
			console.log(`Set reverb wet to ${wet}, dry to ${1 - wet}`);
		}
	}, []);

	return (
		<SafeAreaView>
			<View>
				<Slider
					style={{ width: "90%" }}
					minimumValue={0}
					maximumValue={1}
					value={reverbWet}
					step={0.1}
					onValueChange={setReverbWet}
				/>
			</View>
		</SafeAreaView>
	);
}
