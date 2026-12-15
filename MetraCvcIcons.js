import React from 'react';
import Svg, { Circle, G, Line, Path, Polyline, Rect } from 'react-native-svg';

const COMMON = Object.freeze({ fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' });

function CvcIcon({ name, size = 36, color = '#10384B', strokeWidth = 1.9 }) {
  const p = { ...COMMON, stroke: color, strokeWidth };
  const key = String(name || '').toLowerCase();
  let body = null;

  if (key === 'info') {
    body = <G {...p}><Circle cx="14" cy="14" r="10" /><Line x1="14" y1="12" x2="14" y2="20" /><Circle cx="14" cy="8" r="0.8" /></G>;
  } else if (key === 'tools' || key === 'equipment') {
    body = <G {...p}>
      <Path d="M8 4.8a5.1 5.1 0 0 0 6.4 6.4L23 19.8a2.3 2.3 0 1 1-3.2 3.2l-8.6-8.6A5.1 5.1 0 0 1 4.8 8L8 11.2l3.2-3.2L8 4.8Z" />
      <Path d="m16.2 11.4 5.3-5.3 2.4-.8-.8 2.4-5.3 5.3" />
      <Line x1="6.4" y1="21.6" x2="13.7" y2="14.3" />
    </G>;
  } else if (key === 'meter' || key === 'counter') {
    body = <G {...p}>
      <Circle cx="14" cy="14" r="10" />
      <Path d="M7.7 18.7a7.5 7.5 0 1 1 12.6 0" />
      <Line x1="14" y1="14" x2="18.8" y2="9.7" />
      <Circle cx="14" cy="14" r="1.2" />
      <Rect x="9" y="19.2" width="10" height="3.3" rx="1" />
    </G>;
  } else if (key === 'temperature' || key === 'thermometer') {
    body = <G {...p}>
      <Path d="M12 5.5a3 3 0 0 1 6 0v10.1a5.2 5.2 0 1 1-6 0V5.5Z" />
      <Line x1="15" y1="7" x2="15" y2="18.5" />
      <Circle cx="15" cy="20.5" r="2.1" />
      <Line x1="19.7" y1="8.2" x2="22.8" y2="8.2" />
      <Line x1="19.7" y1="12.1" x2="22" y2="12.1" />
    </G>;
  } else if (key === 'distribution' || key === 'network') {
    body = <G {...p}>
      <Path d="M4 9h8v5h6v-4h6" />
      <Path d="M12 14v7h7" />
      <Circle cx="4.5" cy="9" r="1.5" />
      <Circle cx="24" cy="10" r="1.5" />
      <Circle cx="19" cy="21" r="1.5" />
      <Path d="M9.5 6.4h5v5h-5Z" />
    </G>;
  } else if (key === 'local' || key === 'building') {
    body = <G {...p}>
      <Path d="M5 24V8.5L14 4l9 4.5V24" />
      <Path d="M9 24v-6h10v6" />
      <Rect x="8" y="10" width="4" height="4" rx=".6" />
      <Rect x="16" y="10" width="4" height="4" rx=".6" />
      <Line x1="3" y1="24" x2="25" y2="24" />
    </G>;
  } else if (key === 'regulation' || key === 'controller') {
    body = <G {...p}>
      <Rect x="4" y="5" width="20" height="18" rx="3" />
      <Rect x="7.5" y="8" width="13" height="5" rx="1" />
      <Line x1="8" y1="17.5" x2="20" y2="17.5" />
      <Circle cx="10" cy="17.5" r="1.7" />
      <Line x1="8" y1="21" x2="20" y2="21" />
      <Circle cx="17" cy="21" r="1.7" />
    </G>;
  } else if (key === 'remark' || key === 'warning') {
    body = <G {...p}>
      <Path d="M14 4 25 23H3L14 4Z" />
      <Line x1="14" y1="10" x2="14" y2="16" />
      <Circle cx="14" cy="19.5" r=".9" fill={color} stroke="none" />
    </G>;
  } else if (key === 'photo' || key === 'camera') {
    body = <G {...p}>
      <Path d="M5 9h4l1.7-2.5h6.6L19 9h4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V11a2 2 0 0 1 2-2Z" />
      <Circle cx="14" cy="16" r="4.2" />
      <Circle cx="21.3" cy="12" r=".9" fill={color} stroke="none" />
    </G>;
  } else if (key === 'home') {
    body = <G {...p}>
      <Path d="M4 13.2 14 4l10 9.2" />
      <Path d="M6.5 11.8V24h15V11.8" />
      <Path d="M11 24v-7h6v7" />
    </G>;
  } else if (key === 'plate' || key === 'tag') {
    body = <G {...p}>
      <Rect x="4" y="6" width="20" height="16" rx="2.5" />
      <Circle cx="8.5" cy="10.3" r="1.2" />
      <Line x1="12" y1="10.3" x2="20.5" y2="10.3" />
      <Line x1="7.5" y1="15" x2="20.5" y2="15" />
      <Line x1="7.5" y1="18.7" x2="17" y2="18.7" />
    </G>;
  } else if (key === 'microphone' || key === 'mic') {
    body = <G {...p}>
      <Rect x="10" y="4" width="8" height="13" rx="4" />
      <Path d="M7.5 13.5a6.5 6.5 0 0 0 13 0" />
      <Line x1="14" y1="20" x2="14" y2="24" />
      <Line x1="10.5" y1="24" x2="17.5" y2="24" />
    </G>;
  } else if (key === 'plus' || key === 'add') {
    body = <G {...p}><Circle cx="14" cy="14" r="10" /><Line x1="14" y1="9" x2="14" y2="19" /><Line x1="9" y1="14" x2="19" y2="14" /></G>;
  } else if (key === 'eye' || key === 'view') {
    body = <G {...p}><Path d="M3.5 14s3.8-6.5 10.5-6.5S24.5 14 24.5 14 20.7 20.5 14 20.5 3.5 14 3.5 14Z" /><Circle cx="14" cy="14" r="3.2" /></G>;
  } else if (key === 'trash' || key === 'delete') {
    body = <G {...p}><Path d="M6.5 8h15" /><Path d="M10 8V5h8v3" /><Path d="M8.2 8 9.3 24h9.4l1.1-16" /><Line x1="12" y1="12" x2="12.6" y2="20" /><Line x1="16" y1="12" x2="15.4" y2="20" /></G>;
  } else if (key === 'document') {
    body = <G {...p}>
      <Path d="M7 3.8h9l5 5V24H7Z" />
      <Path d="M16 3.8V9h5" />
      <Line x1="10" y1="13" x2="18" y2="13" />
      <Line x1="10" y1="17" x2="18" y2="17" />
      <Line x1="10" y1="21" x2="16" y2="21" />
    </G>;
  } else if (key === 'cloud-check' || key === 'cloud-online') {
    body = <G {...p}>
      <Path d="M8.5 21.5h11.5a4.8 4.8 0 0 0 .4-9.6A6.5 6.5 0 0 0 7.8 11.55 5 5 0 0 0 8.5 21.5Z" />
      <Polyline points="10.5,16.5 13,19 18,13.5" />
    </G>;
  } else if (key === 'cloud-sync' || key === 'cloud-pending') {
    body = <G {...p}>
      <Path d="M8.5 21.5h11.5a4.8 4.8 0 0 0 .4-9.6A6.5 6.5 0 0 0 7.8 11.55 5 5 0 0 0 8.5 21.5Z" />
      <Path d="M11 15.3a3.3 3.3 0 0 1 5.6-1.7M17 12.4v2h-2" />
      <Path d="M17 17.7a3.3 3.3 0 0 1-5.6 1.7M11 20.6v-2h2" />
    </G>;
  } else if (key === 'cloud-off') {
    body = <G {...p}>
      <Path d="M8.5 21.5h11.5a4.8 4.8 0 0 0 .4-9.6A6.5 6.5 0 0 0 7.8 11.55 5 5 0 0 0 8.5 21.5Z" />
      <Line x1="4" y1="4" x2="24" y2="24" />
    </G>;
  } else if (key === 'device' || key === 'phone') {
    body = <G {...p}>
      <Rect x="8" y="3.5" width="12" height="21" rx="2.5" />
      <Line x1="8" y1="19.5" x2="20" y2="19.5" />
      <Circle cx="14" cy="21.7" r=".9" fill={color} stroke="none" />
    </G>;
  } else if (key === 'note' || key === 'edit') {
    body = <G {...p}>
      <Path d="M18.4 4.6a2.3 2.3 0 0 1 3.3 3.3L9.5 20.1l-4.4 1.1 1.1-4.4Z" />
      <Line x1="16.2" y1="6.8" x2="19.5" y2="10.1" />
    </G>;
  } else if (key === 'export' || key === 'download') {
    body = <G {...p}>
      <Path d="M14 4v13" />
      <Polyline points="9,12.5 14,17.5 19,12.5" />
      <Path d="M5 20h18" />
    </G>;
  } else if (key === 'flash' || key === 'express') {
    body = <G {...p}>
      <Path d="M15.5 3.5 6 16h6.5L12.5 24.5 22 12h-6.5L15.5 3.5Z" />
    </G>;
  } else if (key === 'plus-plain') {
    body = <G {...p}>
      <Line x1="14" y1="6.5" x2="14" y2="21.5" />
      <Line x1="6.5" y1="14" x2="21.5" y2="14" />
    </G>;
  } else if (key === 'close' || key === 'x') {
    body = <G {...p}>
      <Line x1="7.5" y1="7.5" x2="20.5" y2="20.5" />
      <Line x1="20.5" y1="7.5" x2="7.5" y2="20.5" />
    </G>;
  } else if (key === 'copy' || key === 'duplicate') {
    body = <G {...p}>
      <Rect x="9.5" y="9.5" width="13" height="13" rx="2.5" />
      <Path d="M18.5 9.5V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v9.5a2 2 0 0 0 2 2h2.5" />
    </G>;
  } else if (key === 'more' || key === 'menu') {
    body = <G {...p}>
      <Circle cx="7.5" cy="14" r="1.4" fill={color} stroke="none" />
      <Circle cx="14" cy="14" r="1.4" fill={color} stroke="none" />
      <Circle cx="20.5" cy="14" r="1.4" fill={color} stroke="none" />
    </G>;
  } else if (key === 'chevron-down') {
    body = <G {...p}><Polyline points="8,11 14,17 20,11" /></G>;
  } else if (key === 'chevron-up') {
    body = <G {...p}><Polyline points="8,17 14,11 20,17" /></G>;
  } else if (key === 'refresh' || key === 'sync') {
    body = <G {...p}>
      <Path d="M22 12.5A8.2 8.2 0 0 0 7.2 8.6" />
      <Polyline points="6.5,4.5 6.8,9 11.2,8.6" />
      <Path d="M6 15.5a8.2 8.2 0 0 0 14.8 3.9" />
      <Polyline points="21.5,23.5 21.2,19 16.8,19.4" />
    </G>;
  } else if (key === 'undo') {
    body = <G {...p}>
      <Polyline points="8,6.5 4.5,10 8,13.5" />
      <Path d="M5 10h10.5a6 6 0 0 1 0 12H10" />
    </G>;
  } else if (key === 'fan' || key === 'vmc') {
    body = <G {...p}>
      <Circle cx="14" cy="14" r="10.5" />
      <Circle cx="14" cy="14" r="1.6" />
      <Path d="M14 12.4c-.4-3 .6-5.6 3.2-6.2 1.6 1.8.3 4.8-3.2 6.2Z" />
      <Path d="M15.5 14.8c2.8 1.1 4.5 3.3 3.7 5.8-2.4.5-4.3-2.1-3.7-5.8Z" />
      <Path d="M12.5 14.8c-2.4 1.9-5.1 2.3-6.9.4.8-2.3 4-2.6 6.9-.4Z" />
    </G>;
  } else if (key === 'flame' || key === 'ignition') {
    body = <G {...p}>
      <Path d="M14 3.5c2.6 3.8 6.8 6.6 6.8 12a6.8 6.8 0 0 1-13.6 0c0-2.8 1.3-4.6 2.8-6 0 2.6 1.2 4 2.6 4 0-3.8-1-6.2 1.4-10Z" />
      <Path d="M14 24.5a2.9 2.9 0 0 1-2.9-2.9c0-1.8 1.5-2.8 2.9-4.6 1.4 1.8 2.9 2.8 2.9 4.6a2.9 2.9 0 0 1-2.9 2.9Z" />
    </G>;
  } else if (key === 'map' || key === 'location') {
    body = <G {...p}>
      <Path d="M9.5 5 4 7v16l5.5-2 9 2 5.5-2V5l-5.5 2-9-2Z" />
      <Line x1="9.5" y1="5" x2="9.5" y2="21" />
      <Line x1="18.5" y1="7" x2="18.5" y2="23" />
    </G>;
  } else if (key === 'grid' || key === 'groups') {
    body = <G {...p}>
      <Rect x="4" y="4" width="8.5" height="8.5" rx="1.8" />
      <Rect x="15.5" y="4" width="8.5" height="8.5" rx="1.8" />
      <Rect x="4" y="15.5" width="8.5" height="8.5" rx="1.8" />
      <Rect x="15.5" y="15.5" width="8.5" height="8.5" rx="1.8" />
    </G>;
  } else if (key === 'gallery' || key === 'image') {
    body = <G {...p}>
      <Rect x="3.5" y="4.5" width="21" height="19" rx="2.5" />
      <Circle cx="10" cy="11" r="2.4" />
      <Path d="M4 20.5 10.5 13.5 15 17.5 19 13.5 24 19" />
    </G>;
  } else if (key === 'chevron-left') {
    body = <G {...p}><Path d="M17 5.5 9.5 14l7.5 8.5" /></G>;
  } else if (key === 'chevron-right') {
    body = <G {...p}><Path d="M11 5.5 18.5 14 11 22.5" /></G>;
  } else if (key === 'clock' || key === 'pending') {
    body = <G {...p}>
      <Circle cx="14" cy="14" r="10" />
      <Line x1="14" y1="14" x2="14" y2="8" />
      <Line x1="14" y1="14" x2="18.5" y2="16.5" />
    </G>;
  } else if (key === 'settings' || key === 'gear') {
    body = <G {...p}>
      <Circle cx="14" cy="14" r="8" />
      <Circle cx="14" cy="14" r="1.3" fill={color} stroke="none" />
      <Line x1="14" y1="2" x2="14" y2="5" />
      <Line x1="14" y1="23" x2="14" y2="26" />
      <Line x1="2" y1="14" x2="5" y2="14" />
      <Line x1="23" y1="14" x2="26" y2="14" />
      <Line x1="5.5" y1="5.5" x2="7.6" y2="7.6" />
      <Line x1="20.4" y1="20.4" x2="22.5" y2="22.5" />
      <Line x1="5.5" y1="22.5" x2="7.6" y2="20.4" />
      <Line x1="20.4" y1="7.6" x2="22.5" y2="5.5" />
    </G>;
  } else if (key === 'drop' || key === 'water') {
    body = <G {...p}>
      <Path d="M14 3.8c3.6 4.6 7.2 8.6 7.2 12.6a7.2 7.2 0 0 1-14.4 0c0-4 3.6-8 7.2-12.6Z" />
      <Path d="M10.6 17.2a3.6 3.6 0 0 0 3.2 3.4" />
    </G>;
  } else if (key === 'bolt' || key === 'electric') {
    body = <G {...p}>
      <Path d="M15.6 3.5 7 15.6h6.2l-1.6 8.9 9.4-12.6h-6.4l1-8.4Z" />
    </G>;
  } else if (key === 'gauge' || key === 'pressure') {
    body = <G {...p}>
      <Circle cx="14" cy="14" r="9.5" />
      <Path d="M8.2 17.6a6.4 6.4 0 1 1 11.6 0" />
      <Line x1="14" y1="14.6" x2="10.4" y2="10.4" />
      <Circle cx="14" cy="14.6" r="1.3" />
    </G>;
  } else if (key === 'arrow-out' || key === 'depart') {
    body = <G {...p}>
      <Line x1="5" y1="14" x2="21.5" y2="14" />
      <Polyline points="16,8.5 21.5,14 16,19.5" />
    </G>;
  } else if (key === 'arrow-in' || key === 'retour') {
    body = <G {...p}>
      <Line x1="23" y1="14" x2="6.5" y2="14" />
      <Polyline points="12,8.5 6.5,14 12,19.5" />
    </G>;
  } else if (key === 'tank' || key === 'storage') {
    body = <G {...p}>
      <Rect x="8" y="4" width="12" height="20" rx="5" />
      <Line x1="8" y1="15" x2="20" y2="15" />
      <Line x1="11" y1="24" x2="11" y2="25.5" />
      <Line x1="17" y1="24" x2="17" y2="25.5" />
    </G>;
  } else if (key === 'ph') {
    body = <G {...p}>
      <Rect x="4.5" y="6" width="19" height="16" rx="4" />
      <Path d="M9 18v-8h2.6a2.2 2.2 0 0 1 0 4.4H9" />
      <Path d="M15.5 10v8M15.5 14h4M19.5 10v8" />
    </G>;
  } else if (key === 'search') {
    body = <G {...p}>
      <Circle cx="12.5" cy="12.5" r="7.5" />
      <Line x1="17.8" y1="17.8" x2="24.5" y2="24.5" />
    </G>;
  } else if (key === 'control' || key === 'check') {
    body = <G {...p}>
      <Rect x="6" y="5.5" width="16" height="19" rx="2.5" />
      <Path d="M10 5.5V3.8h8v1.7" />
      <Polyline points="9,14 12,17 19,10" />
      <Line x1="10" y1="21" x2="18" y2="21" />
    </G>;
  } else if (key === 'star' || key === 'pin') {
    body = <G {...p}><Path d="M14 4.6l2.8 5.8 6.4.9-4.6 4.5 1.1 6.4L14 19.2l-5.7 3 1.1-6.4-4.6-4.5 6.4-.9Z" /></G>;
  } else if (key === 'star-filled' || key === 'pinned') {
    body = <G {...p}><Path d="M14 4.6l2.8 5.8 6.4.9-4.6 4.5 1.1 6.4L14 19.2l-5.7 3 1.1-6.4-4.6-4.5 6.4-.9Z" fill={color} /></G>;
  } else if (key === 'eye-off' || key === 'hide') {
    body = <G {...p}>
      <Path d="M3.5 14s3.8-6.5 10.5-6.5S24.5 14 24.5 14 20.7 20.5 14 20.5 3.5 14 3.5 14Z" />
      <Circle cx="14" cy="14" r="3.2" />
      <Line x1="5.5" y1="22.5" x2="22.5" y2="5.5" />
    </G>;
  } else if (key === 'lock') {
    body = <G {...p}>
      <Rect x="7" y="12.5" width="14" height="10.5" rx="2.6" />
      <Path d="M10 12.5V9.6a4 4 0 0 1 8 0v2.9" />
      <Line x1="14" y1="16.4" x2="14" y2="19" />
    </G>;
  } else if (key === 'layout' || key === 'customize') {
    body = <G {...p}>
      <Rect x="4.8" y="4.8" width="8.2" height="8.2" rx="2" />
      <Rect x="15" y="4.8" width="8.2" height="5.2" rx="2" />
      <Rect x="15" y="12" width="8.2" height="11.2" rx="2" />
      <Rect x="4.8" y="15" width="8.2" height="8.2" rx="2" />
    </G>;
  } else if (key === 'play' || key === 'resume') {
    body = <G {...p}><Circle cx="14" cy="14" r="10" /><Path d="M12 9.8v8.4l6.4-4.2Z" /></G>;
  } else if (key === 'upload' || key === 'import') {
    body = <G {...p}>
      <Path d="M14 18V5.5" />
      <Polyline points="9,10.5 14,5.5 19,10.5" />
      <Path d="M5.5 18.5v2.8a2.2 2.2 0 0 0 2.2 2.2h12.6a2.2 2.2 0 0 0 2.2-2.2v-2.8" />
    </G>;
  } else if (key === 'calculator') {
    body = <G {...p}>
      <Rect x="6.5" y="4" width="15" height="20" rx="2.6" />
      <Rect x="9.4" y="7" width="9.2" height="4" rx="1" />
      <Circle cx="10.6" cy="15" r="0.9" fill={color} stroke="none" />
      <Circle cx="14" cy="15" r="0.9" fill={color} stroke="none" />
      <Circle cx="17.4" cy="15" r="0.9" fill={color} stroke="none" />
      <Circle cx="10.6" cy="19.2" r="0.9" fill={color} stroke="none" />
      <Circle cx="14" cy="19.2" r="0.9" fill={color} stroke="none" />
      <Circle cx="17.4" cy="19.2" r="0.9" fill={color} stroke="none" />
    </G>;
  } else if (key === 'expand' || key === 'detailed') {
    body = <G {...p}><Path d="M5 10.5V5h5.5" /><Path d="M23 10.5V5h-5.5" /><Path d="M5 17.5V23h5.5" /><Path d="M23 17.5V23h-5.5" /></G>;
  } else if (key === 'collapse' || key === 'compact') {
    body = <G {...p}><Path d="M10.5 5v5.5H5" /><Path d="M17.5 5v5.5H23" /><Path d="M10.5 23v-5.5H5" /><Path d="M17.5 23v-5.5H23" /></G>;
  } else if (key === 'flag' || key === 'action') {
    body = <G {...p}><Line x1="7" y1="4.5" x2="7" y2="24" /><Path d="M7 5.5h12.6l-2.7 4.3 2.7 4.3H7" /></G>;
  } else if (key === 'route' || key === 'journey') {
    body = <G {...p}>
      <Circle cx="7" cy="7" r="2.4" />
      <Circle cx="21" cy="21" r="2.4" />
      <Path d="M9.4 7H18a3.5 3.5 0 0 1 0 7h-8a3.5 3.5 0 0 0 0 7h8.6" />
    </G>;
  } else if (key === 'chart' || key === 'stats') {
    body = <G {...p}>
      <Line x1="4.5" y1="23.5" x2="23.5" y2="23.5" />
      <Rect x="7" y="14" width="3.4" height="9.5" rx="0.9" />
      <Rect x="12.3" y="9" width="3.4" height="14.5" rx="0.9" />
      <Rect x="17.6" y="5" width="3.4" height="18.5" rx="0.9" />
    </G>;
  } else if (key === 'list') {
    body = <G {...p}>
      <Line x1="10.5" y1="8" x2="23" y2="8" />
      <Line x1="10.5" y1="14" x2="23" y2="14" />
      <Line x1="10.5" y1="20" x2="23" y2="20" />
      <Circle cx="6" cy="8" r="1.2" fill={color} stroke="none" />
      <Circle cx="6" cy="14" r="1.2" fill={color} stroke="none" />
      <Circle cx="6" cy="20" r="1.2" fill={color} stroke="none" />
    </G>;
  } else if (key === 'tick' || key === 'done') {
    body = <G {...p}><Polyline points="6,14.5 11.5,20 22,8.5" /></G>;
  } else {
    body = <G {...p}><Circle cx="14" cy="14" r="10" /><Path d="M9 14h10M14 9v10" /></G>;
  }

  return <Svg width={size} height={size} viewBox="0 0 28 28" accessibilityElementsHidden>{body}</Svg>;
}

export { CvcIcon };
