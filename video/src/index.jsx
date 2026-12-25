import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { Film } from './Film.jsx';
import { TOTAL } from './scenes.js';

const Root = () => <>
  <Composition id="wide" component={Film} width={1920} height={1080} fps={30} durationInFrames={TOTAL} />
  <Composition id="tall" component={Film} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />
</>;
registerRoot(Root);
