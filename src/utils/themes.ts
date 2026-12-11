export type ColorThemeId = 'sage' | 'blue' | 'wine' | 'ochre';

export interface PanelPalette {
  headerBar: string;
  titleText: string;
  actionHover: string;
  focusOutline: string;
  blockedPaste: string;
  textareaSurface: string;
  textareaRing: string;
  footerBar: string;
}

export interface ColorThemeConfig {
  id: ColorThemeId;
  label: string;
  swatchTop: string;
  swatchBottom: string;
  metaThemeColor: string;
  pageBg: string;
  topRibbon: string;
  headerBar: string;
  headerTitle: string;
  headerButton: string;
  headerButtonActive: string;
  headerResetButton: string;
  cardFrame: string;
  leftPaneDividerBorder: string;
  splitDividerIdle: string;
  splitDividerActive: string;
  splitDividerHandle: string;
  panel: PanelPalette;
  drawerShell: string;
  drawerHeader: string;
  drawerIcon: string;
  drawerTitle: string;
  drawerSaveButton: string;
  drawerCloseButton: string;
  drawerCard: string;
  drawerFooter: string;
  modalBox: string;
  modalTitle: string;
  modalButton: string;
}

export const DEFAULT_COLOR_THEME: ColorThemeId = 'sage';

const HEADER_BTN_BASE =
  'items-center justify-center min-h-[34px] min-w-[34px] px-2 text-xs font-semibold rounded-md border disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0';

const HEADER_ACTIVE_BTN_BASE =
  'inline-flex items-center justify-center min-h-[34px] min-w-[34px] px-2 text-xs font-semibold rounded-md border focus-visible:outline-2 focus-visible:outline-offset-2 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0';

function createHeaderButtons(surface: string, activeSurface: string) {
  return {
    headerButton: `inline-flex ${HEADER_BTN_BASE} ${surface}`,
    headerButtonActive: `${HEADER_ACTIVE_BTN_BASE} ${activeSurface}`,
    headerResetButton: `hidden lg:inline-flex ${HEADER_BTN_BASE} ${surface}`,
  };
}

const SAGE_PANEL: PanelPalette = {
  headerBar:
    'bg-gradient-to-b from-[#EAF4EE] to-[#F6FBF8] dark:from-[#122B22] dark:to-[#0E211A] border-b border-[#CBE1D4] dark:border-[#1E4034]',
  titleText: 'text-[#14533C] dark:text-[#A7F3D0]',
  actionHover:
    'text-[#285343] dark:text-[#CBD5E1] hover:text-[#134235] dark:hover:text-white hover:bg-[#D5ECDF] dark:hover:bg-[#193B2F]',
  focusOutline: 'focus-visible:outline-[#1E7A56] dark:focus-visible:outline-[#6EE7B7]',
  blockedPaste:
    'border-[#1E7A56]/35 dark:border-[#6EE7B7]/45 bg-[#D1FAE5] dark:bg-[#065F46]/50 text-[#14533C] dark:text-[#A7F3D0]',
  textareaSurface:
    'bg-white dark:bg-[#0D1815] focus-within:bg-[#FAFDFA] dark:focus-within:bg-[#0F1E1A]',
  textareaRing: 'focus-visible:ring-[#2E7D5B]/25 dark:focus-visible:ring-[#34D399]/30',
  footerBar:
    'bg-[#F5FAF7] dark:bg-[#0B1A14] border-t border-[#D6E7DD] dark:border-[#1B3A30] text-[#3F6355] dark:text-[#9BB8AC]',
};

const BLUE_PANEL: PanelPalette = {
  headerBar:
    'bg-gradient-to-b from-[#EBF2FB] to-[#F7FAFE] dark:from-[#132442] dark:to-[#0E1C33] border-b border-[#D0DFEF] dark:border-[#213659]',
  titleText: 'text-[#1B3B6B] dark:text-[#BFDBFE]',
  actionHover:
    'text-[#334E68] dark:text-[#CBD5E1] hover:text-[#15315B] dark:hover:text-white hover:bg-[#DCE7F7] dark:hover:bg-[#1E3356]',
  focusOutline: 'focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#60A5FA]',
  blockedPaste:
    'border-[#1D4ED8]/35 dark:border-[#60A5FA]/45 bg-[#DBEAFE] dark:bg-[#1E3A8A]/50 text-[#1E40AF] dark:text-[#BFDBFE]',
  textareaSurface:
    'bg-white dark:bg-[#0F172A] focus-within:bg-[#FAFCFF] dark:focus-within:bg-[#111C31]',
  textareaRing: 'focus-visible:ring-[#2563EB]/25 dark:focus-visible:ring-[#60A5FA]/30',
  footerBar:
    'bg-[#F6F9FD] dark:bg-[#0B1526] border-t border-[#D8E4F2] dark:border-[#1E324F] text-[#475E7A] dark:text-[#94A3B8]',
};

const WINE_PANEL: PanelPalette = {
  headerBar:
    'bg-gradient-to-b from-[#F7ECF1] to-[#FDF8FA] dark:from-[#2B1623] dark:to-[#20111A] border-b border-[#E3CFD8] dark:border-[#3D2234]',
  titleText: 'text-[#5C223D] dark:text-[#FBCFE8]',
  actionHover:
    'text-[#63324A] dark:text-[#CBD5E1] hover:text-[#4B1D34] dark:hover:text-white hover:bg-[#EBD8E1] dark:hover:bg-[#3A1F31]',
  focusOutline: 'focus-visible:outline-[#8C3B5E] dark:focus-visible:outline-[#F472B6]',
  blockedPaste:
    'border-[#8C3B5E]/35 dark:border-[#F472B6]/45 bg-[#FCE7F3] dark:bg-[#831843]/50 text-[#702247] dark:text-[#FBCFE8]',
  textareaSurface:
    'bg-white dark:bg-[#161118] focus-within:bg-[#FFFCFD] dark:focus-within:bg-[#1D1520]',
  textareaRing: 'focus-visible:ring-[#8C3B5E]/25 dark:focus-visible:ring-[#F472B6]/30',
  footerBar:
    'bg-[#FBF6F8] dark:bg-[#130D15] border-t border-[#E6D5DD] dark:border-[#372230] text-[#6E4559] dark:text-[#BDA3B1]',
};

const OCHRE_PANEL: PanelPalette = {
  headerBar:
    'bg-gradient-to-b from-[#F8F0DF] to-[#FDFBF5] dark:from-[#2B2314] dark:to-[#201A0F] border-b border-[#E3D6B8] dark:border-[#3D3320]',
  titleText: 'text-[#5C4317] dark:text-[#FDE68A]',
  actionHover:
    'text-[#634B22] dark:text-[#CBD5E1] hover:text-[#4A3714] dark:hover:text-white hover:bg-[#EDE1C5] dark:hover:bg-[#382F1D]',
  focusOutline: 'focus-visible:outline-[#A16207] dark:focus-visible:outline-[#FCD34D]',
  blockedPaste:
    'border-[#A16207]/35 dark:border-[#FCD34D]/45 bg-[#FEF3C7] dark:bg-[#78350F]/50 text-[#714D11] dark:text-[#FDE68A]',
  textareaSurface:
    'bg-white dark:bg-[#151410] focus-within:bg-[#FFFEFA] dark:focus-within:bg-[#1B1913]',
  textareaRing: 'focus-visible:ring-[#B8862D]/25 dark:focus-visible:ring-[#FACC15]/30',
  footerBar:
    'bg-[#FCF9F2] dark:bg-[#12100C] border-t border-[#E6DBC3] dark:border-[#362E1E] text-[#6B5734] dark:text-[#BFB39A]',
};

const COLOR_THEMES: Record<ColorThemeId, ColorThemeConfig> = {
  sage: {
    id: 'sage',
    label: 'Forest Sage',
    swatchTop: 'bg-[#2B7A58]',
    swatchBottom: 'bg-[#A8D5BE]',
    metaThemeColor: '#E3F1E9',
    pageBg: 'bg-gradient-to-b from-[#E9F3ED] to-[#F5F9F7] dark:from-[#091712] dark:to-[#060E0B]',
    topRibbon: 'bg-[#2B7A58] dark:bg-[#34D399]',
    headerBar:
      'bg-gradient-to-b from-[#E3F1E9] to-[#F3F9F5] dark:from-[#102820] dark:to-[#0B1C16] border-b border-[#C5DDD0] dark:border-[#1B3A31] shadow-[0_1px_3px_rgba(19,66,53,0.06)] dark:shadow-[0_1px_4px_rgba(0,0,0,0.3)]',
    headerTitle: 'text-[#134235] dark:text-[#F1FAF6]',
    ...createHeaderButtons(
      'border-[#BDD6C8] dark:border-white/15 bg-white/85 dark:bg-white/10 text-[#1F4E3F] dark:text-[#D8ECE4] hover:bg-white dark:hover:bg-white/20 hover:border-[#8AB9A0] hover:text-[#134235] dark:hover:text-white focus-visible:outline-[#1E7A56] dark:focus-visible:outline-[#6EE7B7]',
      'border-[#4EA882]/70 dark:border-[#6EE7B7]/55 bg-[#D5EFE2] dark:bg-[#10B981]/20 text-[#14533C] dark:text-[#ECFDF5] hover:bg-[#C3E7D5] dark:hover:bg-[#10B981]/30 focus-visible:outline-[#1E7A56] dark:focus-visible:outline-[#6EE7B7]',
    ),
    cardFrame:
      'bg-white dark:bg-[#0D1815] border border-[#C6DDD0] dark:border-[#1B3830] shadow-[0_4px_16px_rgba(19,66,53,0.07)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.35)]',
    leftPaneDividerBorder: 'border-[#C8E0D3] dark:border-[#1B3830]',
    splitDividerIdle:
      'bg-[#D2E4DA] dark:bg-[#1B3830] hover:bg-[#9CC6B0] dark:hover:bg-[#2B594B]',
    splitDividerActive: 'bg-[#2E7D5B]/35 dark:bg-[#34D399]/40',
    splitDividerHandle:
      'bg-[#6D9883] dark:bg-[#497B6A] group-hover:bg-[#14533C] dark:group-hover:bg-[#6EE7B7]',
    panel: SAGE_PANEL,
    drawerShell:
      'bg-[#F7FAF8] dark:bg-[#0D1815] border-l border-[#C5DDD0] dark:border-[#1B3A31]',
    drawerHeader:
      'bg-gradient-to-b from-[#E3F1E9] to-[#F3F9F5] dark:from-[#102820] dark:to-[#0B1C16] border-b border-[#C5DDD0] dark:border-[#1B3A31]',
    drawerIcon: 'text-[#1E7A56] dark:text-[#6EE7B7]',
    drawerTitle: 'text-[#134235] dark:text-white',
    drawerSaveButton:
      'border-[#86C7A8] dark:border-[#6EE7B7]/40 bg-white/90 dark:bg-white/12 text-[#14533C] dark:text-[#ECFDF5] hover:bg-white dark:hover:bg-white/22 focus-visible:outline-[#1E7A56] dark:focus-visible:outline-[#6EE7B7]',
    drawerCloseButton:
      'text-[#3F6355] dark:text-[#CBD5E1] hover:bg-white/80 dark:hover:bg-white/15 hover:text-[#134235] dark:hover:text-white focus-visible:outline-[#1E7A56] dark:focus-visible:outline-[#6EE7B7]',
    drawerCard:
      'border-[#D0E2D8] dark:border-[#1E3D33] bg-white dark:bg-[#11221D] hover:border-[#8AB9A0] dark:hover:border-[#346B59] hover:bg-[#FAFDFA] dark:hover:bg-[#152B24]',
    drawerFooter:
      'border-[#D0E2D8] dark:border-[#1B3A31] bg-[#EBF4EF] dark:bg-[#0A1411]',
    modalBox: 'bg-white dark:bg-[#0D1815] border-[#C5DDD0] dark:border-[#1B3A31]',
    modalTitle: 'text-[#134235] dark:text-[#F1FAF6]',
    modalButton: 'bg-[#1E6B4D] hover:bg-[#17573E]',
  },

  blue: {
    id: 'blue',
    label: 'Sovereign Blue',
    swatchTop: 'bg-[#2E5FA8]',
    swatchBottom: 'bg-[#B3CDF0]',
    metaThemeColor: '#E5EFFB',
    pageBg: 'bg-gradient-to-b from-[#EAF1F9] to-[#F5F8FC] dark:from-[#091324] dark:to-[#060C17]',
    topRibbon: 'bg-[#2E5FA8] dark:bg-[#60A5FA]',
    headerBar:
      'bg-gradient-to-b from-[#E5EFFB] to-[#F4F8FD] dark:from-[#10213D] dark:to-[#0B1629] border-b border-[#C9D8E8] dark:border-[#1E324F] shadow-[0_1px_3px_rgba(21,49,91,0.06)] dark:shadow-[0_1px_4px_rgba(0,0,0,0.3)]',
    headerTitle: 'text-[#15315B] dark:text-white',
    ...createHeaderButtons(
      'border-[#C3D4E6] dark:border-white/15 bg-white/85 dark:bg-white/10 text-[#284263] dark:text-[#E2E8F0] hover:bg-white dark:hover:bg-white/20 hover:border-[#94B3D1] hover:text-[#15315B] dark:hover:text-white focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#7DD3FC]',
      'border-[#60A5FA]/70 dark:border-[#7DD3FC]/55 bg-[#DCEBFA] dark:bg-[#38BDF8]/20 text-[#1D4ED8] dark:text-[#F0F9FF] hover:bg-[#CBE2F9] dark:hover:bg-[#38BDF8]/30 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#7DD3FC]',
    ),
    cardFrame:
      'bg-white dark:bg-[#0F172A] border border-[#CBD8E6] dark:border-[#1E324F] shadow-[0_4px_16px_rgba(23,42,78,0.07)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.35)]',
    leftPaneDividerBorder: 'border-[#D5E1F0] dark:border-[#1E324F]',
    splitDividerIdle:
      'bg-[#D6E2EE] dark:bg-[#1E324F] hover:bg-[#A6C1DC] dark:hover:bg-[#31507A]',
    splitDividerActive: 'bg-[#2563EB]/35 dark:bg-[#3B82F6]/45',
    splitDividerHandle:
      'bg-[#7A94B0] dark:bg-[#527094] group-hover:bg-[#1E3A8A] dark:group-hover:bg-[#93C5FD]',
    panel: BLUE_PANEL,
    drawerShell:
      'bg-[#F8FAFC] dark:bg-[#0F172A] border-l border-[#CBD5E1] dark:border-[#1E324F]',
    drawerHeader:
      'bg-gradient-to-b from-[#E5EFFB] to-[#F4F8FD] dark:from-[#10213D] dark:to-[#0B1629] border-b border-[#C9D8E8] dark:border-[#1E324F]',
    drawerIcon: 'text-[#1D4ED8] dark:text-[#93C5FD]',
    drawerTitle: 'text-[#15315B] dark:text-white',
    drawerSaveButton:
      'border-[#93C5FD] dark:border-[#7DD3FC]/40 bg-white/90 dark:bg-white/12 text-[#1D4ED8] dark:text-[#F0F9FF] hover:bg-white dark:hover:bg-white/22 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#7DD3FC]',
    drawerCloseButton:
      'text-[#475569] dark:text-[#CBD5E1] hover:bg-white/80 dark:hover:bg-white/15 hover:text-[#15315B] dark:hover:text-white focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#7DD3FC]',
    drawerCard:
      'border-[#D8E2EC] dark:border-[#213454] bg-white dark:bg-[#132036] hover:border-[#7EA4C9] dark:hover:border-[#3B5B82] hover:bg-[#FAFCFF] dark:hover:bg-[#182945]',
    drawerFooter:
      'border-[#D8E2EC] dark:border-[#1E324F] bg-[#EEF3F8] dark:bg-[#0B1526]',
    modalBox: 'bg-white dark:bg-[#0F172A] border-[#CBD8E6] dark:border-[#1E324F]',
    modalTitle: 'text-[#15315B] dark:text-[#F8FAFC]',
    modalButton: 'bg-[#172A4E] hover:bg-[#1E3A5F]',
  },

  wine: {
    id: 'wine',
    label: 'Heritage Plum',
    swatchTop: 'bg-[#843B5E]',
    swatchBottom: 'bg-[#E3B8CD]',
    metaThemeColor: '#F4E7EE',
    pageBg: 'bg-gradient-to-b from-[#F4ECF0] to-[#FAF6F8] dark:from-[#140B11] dark:to-[#0C070A]',
    topRibbon: 'bg-[#843B5E] dark:bg-[#E879A9]',
    headerBar:
      'bg-gradient-to-b from-[#F4E7EE] to-[#FBF5F8] dark:from-[#291421] dark:to-[#1B0E16] border-b border-[#DECBD4] dark:border-[#3A2233] shadow-[0_1px_3px_rgba(74,29,51,0.06)] dark:shadow-[0_1px_4px_rgba(0,0,0,0.3)]',
    headerTitle: 'text-[#4B1D34] dark:text-[#FDF2F7]',
    ...createHeaderButtons(
      'border-[#D8C2CE] dark:border-white/15 bg-white/85 dark:bg-white/10 text-[#592941] dark:text-[#E9D8E2] hover:bg-white dark:hover:bg-white/20 hover:border-[#B68FA3] hover:text-[#4B1D34] dark:hover:text-white focus-visible:outline-[#8C3B5E] dark:focus-visible:outline-[#F472B6]',
      'border-[#C07A99]/75 dark:border-[#F472B6]/55 bg-[#F2DCE6] dark:bg-[#EC4899]/20 text-[#702247] dark:text-[#FDF2F8] hover:bg-[#EAD0DC] dark:hover:bg-[#EC4899]/30 focus-visible:outline-[#8C3B5E] dark:focus-visible:outline-[#F472B6]',
    ),
    cardFrame:
      'bg-white dark:bg-[#161118] border border-[#DECBD4] dark:border-[#372230] shadow-[0_4px_16px_rgba(74,29,51,0.07)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.35)]',
    leftPaneDividerBorder: 'border-[#E2CDD6] dark:border-[#372230]',
    splitDividerIdle:
      'bg-[#E4D4DC] dark:bg-[#372230] hover:bg-[#C6A3B4] dark:hover:bg-[#59344C]',
    splitDividerActive: 'bg-[#8C3B5E]/35 dark:bg-[#F472B6]/40',
    splitDividerHandle:
      'bg-[#A17B8D] dark:bg-[#7A5168] group-hover:bg-[#5C223D] dark:group-hover:bg-[#F9A8D4]',
    panel: WINE_PANEL,
    drawerShell:
      'bg-[#FAF8F9] dark:bg-[#161118] border-l border-[#DECBD4] dark:border-[#3A2233]',
    drawerHeader:
      'bg-gradient-to-b from-[#F4E7EE] to-[#FBF5F8] dark:from-[#291421] dark:to-[#1B0E16] border-b border-[#DECBD4] dark:border-[#3A2233]',
    drawerIcon: 'text-[#843B5E] dark:text-[#F9A8D4]',
    drawerTitle: 'text-[#4B1D34] dark:text-white',
    drawerSaveButton:
      'border-[#D4A5BC] dark:border-[#F472B6]/40 bg-white/90 dark:bg-white/12 text-[#6B2346] dark:text-[#FDF2F8] hover:bg-white dark:hover:bg-white/22 focus-visible:outline-[#8C3B5E] dark:focus-visible:outline-[#F472B6]',
    drawerCloseButton:
      'text-[#664656] dark:text-[#CBD5E1] hover:bg-white/80 dark:hover:bg-white/15 hover:text-[#4B1D34] dark:hover:text-white focus-visible:outline-[#8C3B5E] dark:focus-visible:outline-[#F472B6]',
    drawerCard:
      'border-[#E2D2DA] dark:border-[#382332] bg-white dark:bg-[#1E1621] hover:border-[#B68FA3] dark:hover:border-[#633C56] hover:bg-[#FFFCFD] dark:hover:bg-[#261B2A]',
    drawerFooter:
      'border-[#E2D2DA] dark:border-[#3A2233] bg-[#F5EDF1] dark:bg-[#110C13]',
    modalBox: 'bg-white dark:bg-[#161118] border-[#DECBD4] dark:border-[#3A2233]',
    modalTitle: 'text-[#4B1D34] dark:text-[#FDF2F7]',
    modalButton: 'bg-[#732D4E] hover:bg-[#5E233F]',
  },

  ochre: {
    id: 'ochre',
    label: 'Golden Ochre',
    swatchTop: 'bg-[#B38028]',
    swatchBottom: 'bg-[#E9D5AC]',
    metaThemeColor: '#F5EBD6',
    pageBg: 'bg-gradient-to-b from-[#F5EFE2] to-[#FAF7F0] dark:from-[#14110B] dark:to-[#0C0A07]',
    topRibbon: 'bg-[#B38028] dark:bg-[#FBBF24]',
    headerBar:
      'bg-gradient-to-b from-[#F5EBD6] to-[#FBF7EE] dark:from-[#292113] dark:to-[#1B160D] border-b border-[#DED4BD] dark:border-[#38301E] shadow-[0_1px_3px_rgba(74,55,20,0.06)] dark:shadow-[0_1px_4px_rgba(0,0,0,0.3)]',
    headerTitle: 'text-[#4A3714] dark:text-[#FEFCE8]',
    ...createHeaderButtons(
      'border-[#D8CBAF] dark:border-white/15 bg-white/85 dark:bg-white/10 text-[#57421D] dark:text-[#E8E2D2] hover:bg-white dark:hover:bg-white/20 hover:border-[#B8A276] hover:text-[#4A3714] dark:hover:text-white focus-visible:outline-[#A16207] dark:focus-visible:outline-[#FCD34D]',
      'border-[#C69C4B]/75 dark:border-[#FCD34D]/55 bg-[#F3E6C8] dark:bg-[#EAB308]/20 text-[#714D11] dark:text-[#FEFCE8] hover:bg-[#EBD9B2] dark:hover:bg-[#EAB308]/30 focus-visible:outline-[#A16207] dark:focus-visible:outline-[#FCD34D]',
    ),
    cardFrame:
      'bg-white dark:bg-[#151410] border border-[#DDD3BC] dark:border-[#362E1E] shadow-[0_4px_16px_rgba(74,55,20,0.07)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.35)]',
    leftPaneDividerBorder: 'border-[#E2D6BA] dark:border-[#362E1E]',
    splitDividerIdle:
      'bg-[#E3DAC6] dark:bg-[#362E1E] hover:bg-[#C6B38B] dark:hover:bg-[#594B2E]',
    splitDividerActive: 'bg-[#B8862D]/35 dark:bg-[#FACC15]/40',
    splitDividerHandle:
      'bg-[#A49068] dark:bg-[#7D6C4A] group-hover:bg-[#5C4317] dark:group-hover:bg-[#FDE047]',
    panel: OCHRE_PANEL,
    drawerShell:
      'bg-[#FAF9F5] dark:bg-[#151410] border-l border-[#DED4BD] dark:border-[#38301E]',
    drawerHeader:
      'bg-gradient-to-b from-[#F5EBD6] to-[#FBF7EE] dark:from-[#292113] dark:to-[#1B160D] border-b border-[#DED4BD] dark:border-[#38301E]',
    drawerIcon: 'text-[#A16207] dark:text-[#FCD34D]',
    drawerTitle: 'text-[#4A3714] dark:text-white',
    drawerSaveButton:
      'border-[#D5BA82] dark:border-[#FCD34D]/40 bg-white/90 dark:bg-white/12 text-[#6B4A12] dark:text-[#FEFCE8] hover:bg-white dark:hover:bg-white/22 focus-visible:outline-[#A16207] dark:focus-visible:outline-[#FCD34D]',
    drawerCloseButton:
      'text-[#665638] dark:text-[#CBD5E1] hover:bg-white/80 dark:hover:bg-white/15 hover:text-[#4A3714] dark:hover:text-white focus-visible:outline-[#A16207] dark:focus-visible:outline-[#FCD34D]',
    drawerCard:
      'border-[#E2D9C4] dark:border-[#38301F] bg-white dark:bg-[#1E1B14] hover:border-[#B8A276] dark:hover:border-[#635434] hover:bg-[#FFFEFA] dark:hover:bg-[#262218]',
    drawerFooter:
      'border-[#E2D9C4] dark:border-[#38301E] bg-[#F4EFE3] dark:bg-[#100F0C]',
    modalBox: 'bg-white dark:bg-[#151410] border-[#DED4BD] dark:border-[#38301E]',
    modalTitle: 'text-[#4A3714] dark:text-[#FEFCE8]',
    modalButton: 'bg-[#8A611C] hover:bg-[#704E15]',
  },
};

export const COLOR_THEME_LIST: ColorThemeConfig[] = [
  COLOR_THEMES.sage,
  COLOR_THEMES.blue,
  COLOR_THEMES.wine,
  COLOR_THEMES.ochre,
];

export function isColorThemeId(value: unknown): value is ColorThemeId {
  return value === 'sage' || value === 'blue' || value === 'wine' || value === 'ochre';
}

export function getThemeConfig(id: unknown): ColorThemeConfig {
  return isColorThemeId(id) ? COLOR_THEMES[id] : COLOR_THEMES[DEFAULT_COLOR_THEME];
}
