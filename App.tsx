import { useEffect, useState } from 'react';
import { File } from 'expo-file-system';
import { useAssets } from 'expo-asset';
import AudioTest from './components/audio-test';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

export default function App() {
  const [buffer, setBuffer] = useState<ArrayBuffer | null>(null);
  const src = './assets/piano.mp3';
  const assets = useAssets(require(src))[0];
  let uri: string | null = null;
  if (assets == null || assets.length === 0) {
  } else {
    uri = assets[0].localUri;
  }

  useEffect(() => {
    if (!uri) return;
    void (async () => {
      console.log('fetching', uri);
      const arrayBuffer = uri.startsWith('file://')
        ? (await new File(uri).bytes()).buffer
        : await fetch(uri).then((r) => r.arrayBuffer());
      setBuffer(arrayBuffer);
    })();
  }, [setBuffer, uri]);

  return (
    <SafeAreaProvider>
      <AudioTest arrayBuffer={buffer} />
    </SafeAreaProvider>
  );
}
