import { Drop } from 'phosphor-react-native';
import { colors } from '../design-system/theme/colors';
import { useAppStore } from '../store/useAppStore';
import { waterAppearances } from '../design-system/theme/water-appearances';

/** The existing outlined water-drop UI symbol, not the launcher/app icon. */
export function HydraLogo({ size = 32 }: { size?: number }) {
  const selected = useAppStore(state => state.waterCollection.selected);
  const appearance = waterAppearances[selected];
  return <Drop size={size} color={appearance?.water[0] ?? colors.primary} weight={appearance?.drop ?? 'regular'} />;
}
