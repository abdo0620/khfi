import React from 'react';
import { Composition, Still, registerRoot } from 'remotion';
import { Feature, Film, StoreShot } from './Film.jsx';
import { TOTAL } from './scenes.js';

const Root = () => <>
  <Composition id="wide" component={Film} width={1920} height={1080} fps={30} durationInFrames={TOTAL} defaultProps={{ lang: 'en' }} />
  <Composition id="tall" component={Film} width={1080} height={1920} fps={30} durationInFrames={TOTAL} defaultProps={{ lang: 'en' }} />
  <Still id="shot" component={StoreShot} width={1080} height={1920} defaultProps={{ lang: 'en', n: 0 }} />
  <Still id="feature" component={Feature} width={1024} height={500} defaultProps={{ lang: 'en' }} />
</>;
registerRoot(Root);
