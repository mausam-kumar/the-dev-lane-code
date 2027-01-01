import {onINP} from 'web-vitals/attribution';

onINP(({value, attribution}) => {
  console.log('INP', value, attribution.longAnimationFrameEntries);
});
