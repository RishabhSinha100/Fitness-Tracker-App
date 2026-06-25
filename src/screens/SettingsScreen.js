import React from 'react';

import { useSettingsViewModel } from '../viewmodels/useSettingsViewModel';
import ScreenTemplate from './ScreenTemplate';

export default function SettingsScreen() {
  const { title } = useSettingsViewModel();
  return <ScreenTemplate title={title} />;
}
