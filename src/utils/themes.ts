export type ColorThemeId =
  | 'sage'
  | 'blue'
  | 'wine'
  | 'ochre'
  | 'teal'
  | 'indigo'
  | 'terracotta'
  | 'slate'
  | 'olive'
  | 'crimson';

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

const TEAL_PANEL: PanelPalette = {
  headerBar:
    'bg-gradient-to-b from-[#E6F4F5] to-[#F5FBFC] dark:from-[#0F2A30] dark:to-[#0B1F24] border-b border-[#C5E0E3] dark:border-[#1B3F47]',
  titleText: 'text-[#11505C] dark:text-[#99F6E4]',
  actionHover:
    'text-[#245661] dark:text-[#CBD5E1] hover:text-[#0E414B] dark:hover:text-white hover:bg-[#CFE9EC] dark:hover:bg-[#173941]',
  focusOutline: 'focus-visible:outline-[#0F766E] dark:focus-visible:outline-[#5EEAD4]',
  blockedPaste:
    'border-[#0F766E]/35 dark:border-[#5EEAD4]/45 bg-[#CCFBF1] dark:bg-[#134E4A]/50 text-[#115E59] dark:text-[#99F6E4]',
  textareaSurface:
    'bg-white dark:bg-[#0B171A] focus-within:bg-[#F9FDFD] dark:focus-within:bg-[#0E1E22]',
  textareaRing: 'focus-visible:ring-[#0D9488]/25 dark:focus-visible:ring-[#2DD4BF]/30',
  footerBar:
    'bg-[#F3FAFA] dark:bg-[#091518] border-t border-[#D1E6E9] dark:border-[#193A42] text-[#3B646C] dark:text-[#94B8BE]',
};

const INDIGO_PANEL: PanelPalette = {
  headerBar:
    'bg-gradient-to-b from-[#ECEEFB] to-[#F7F8FE] dark:from-[#1B1E3D] dark:to-[#13162E] border-b border-[#D1D6F0] dark:border-[#2A2F5C]',
  titleText: 'text-[#2B3175] dark:text-[#C7D2FE]',
  actionHover:
    'text-[#3D4378] dark:text-[#CBD5E1] hover:text-[#232863] dark:hover:text-white hover:bg-[#DDE1F7] dark:hover:bg-[#252A54]',
  focusOutline: 'focus-visible:outline-[#4338CA] dark:focus-visible:outline-[#A5B4FC]',
  blockedPaste:
    'border-[#4338CA]/35 dark:border-[#A5B4FC]/45 bg-[#E0E7FF] dark:bg-[#312E81]/50 text-[#3730A3] dark:text-[#C7D2FE]',
  textareaSurface:
    'bg-white dark:bg-[#0F1124] focus-within:bg-[#FAFBFF] dark:focus-within:bg-[#13162D]',
  textareaRing: 'focus-visible:ring-[#4F46E5]/25 dark:focus-visible:ring-[#818CF8]/30',
  footerBar:
    'bg-[#F6F7FD] dark:bg-[#0C0E1E] border-t border-[#D8DCF2] dark:border-[#252A52] text-[#4C5280] dark:text-[#A0A6CC]',
};

const TERRACOTTA_PANEL: PanelPalette = {
  headerBar:
    'bg-gradient-to-b from-[#F8ECE6] to-[#FDF8F5] dark:from-[#2E1B14] dark:to-[#22140F] border-b border-[#E5CEC3] dark:border-[#42281F]',
  titleText: 'text-[#6E3019] dark:text-[#FED7AA]',
  actionHover:
    'text-[#6E3F2C] dark:text-[#CBD5E1] hover:text-[#572513] dark:hover:text-white hover:bg-[#EED9CE] dark:hover:bg-[#3D251C]',
  focusOutline: 'focus-visible:outline-[#C2410C] dark:focus-visible:outline-[#FB923C]',
  blockedPaste:
    'border-[#C2410C]/35 dark:border-[#FB923C]/45 bg-[#FFEDD5] dark:bg-[#7C2D12]/50 text-[#9A3412] dark:text-[#FED7AA]',
  textareaSurface:
    'bg-white dark:bg-[#17110F] focus-within:bg-[#FFFCFA] dark:focus-within:bg-[#1E1613]',
  textareaRing: 'focus-visible:ring-[#C2410C]/25 dark:focus-visible:ring-[#FB923C]/30',
  footerBar:
    'bg-[#FCF7F4] dark:bg-[#130E0C] border-t border-[#E8D6CC] dark:border-[#3A241C] text-[#734C3C] dark:text-[#C4A597]',
};

const SLATE_PANEL: PanelPalette = {
  headerBar:
    'bg-gradient-to-b from-[#ECEFF3] to-[#F7F9FB] dark:from-[#1B222C] dark:to-[#141921] border-b border-[#D2D9E2] dark:border-[#2B3544]',
  titleText: 'text-[#1E293B] dark:text-[#E2E8F0]',
  actionHover:
    'text-[#3B495C] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white hover:bg-[#DCE2EA] dark:hover:bg-[#273140]',
  focusOutline: 'focus-visible:outline-[#475569] dark:focus-visible:outline-[#94A3B8]',
  blockedPaste:
    'border-[#475569]/35 dark:border-[#94A3B8]/45 bg-[#E2E8F0] dark:bg-[#334155]/60 text-[#1E293B] dark:text-[#E2E8F0]',
  textareaSurface:
    'bg-white dark:bg-[#10141A] focus-within:bg-[#FAFBFC] dark:focus-within:bg-[#141921]',
  textareaRing: 'focus-visible:ring-[#475569]/25 dark:focus-visible:ring-[#94A3B8]/30',
  footerBar:
    'bg-[#F6F8FA] dark:bg-[#0D1117] border-t border-[#D9DFE7] dark:border-[#262F3D] text-[#4B586A] dark:text-[#9AA5B5]',
};

const OLIVE_PANEL: PanelPalette = {
  headerBar:
    'bg-gradient-to-b from-[#EFF3E4] to-[#F9FBF4] dark:from-[#212716] dark:to-[#181D10] border-b border-[#D5DEC2] dark:border-[#323B22]',
  titleText: 'text-[#3D4D1A] dark:text-[#D9F99D]',
  actionHover:
    'text-[#4B592B] dark:text-[#CBD5E1] hover:text-[#303D14] dark:hover:text-white hover:bg-[#E0E8CE] dark:hover:bg-[#2C351E]',
  focusOutline: 'focus-visible:outline-[#4D7C0F] dark:focus-visible:outline-[#A3E635]',
  blockedPaste:
    'border-[#4D7C0F]/35 dark:border-[#A3E635]/45 bg-[#ECFCCB] dark:bg-[#365314]/55 text-[#3F6212] dark:text-[#D9F99D]',
  textareaSurface:
    'bg-white dark:bg-[#12150D] focus-within:bg-[#FCFDF9] dark:focus-within:bg-[#171B11]',
  textareaRing: 'focus-visible:ring-[#65A30D]/25 dark:focus-visible:ring-[#A3E635]/30',
  footerBar:
    'bg-[#F7FAF1] dark:bg-[#0F120B] border-t border-[#DCE4CA] dark:border-[#2C351E] text-[#556339] dark:text-[#AEB997]',
};

const CRIMSON_PANEL: PanelPalette = {
  headerBar:
    'bg-gradient-to-b from-[#F8EAEC] to-[#FDF6F7] dark:from-[#2E1419] dark:to-[#220F13] border-b border-[#E5CCD0] dark:border-[#421F26]',
  titleText: 'text-[#6B1D2B] dark:text-[#FECDD3]',
  actionHover:
    'text-[#6E303B] dark:text-[#CBD5E1] hover:text-[#541621] dark:hover:text-white hover:bg-[#EED6DA] dark:hover:bg-[#3D1C23]',
  focusOutline: 'focus-visible:outline-[#BE123C] dark:focus-visible:outline-[#FB7185]',
  blockedPaste:
    'border-[#BE123C]/35 dark:border-[#FB7185]/45 bg-[#FFE4E6] dark:bg-[#881337]/50 text-[#9F1239] dark:text-[#FECDD3]',
  textareaSurface:
    'bg-white dark:bg-[#170F12] focus-within:bg-[#FFFBFC] dark:focus-within:bg-[#1E1418]',
  textareaRing: 'focus-visible:ring-[#BE123C]/25 dark:focus-visible:ring-[#FB7185]/30',
  footerBar:
    'bg-[#FCF5F6] dark:bg-[#130C0F] border-t border-[#E8D3D7] dark:border-[#3A1C22] text-[#73424B] dark:text-[#C49DA5]',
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

  teal: {
    id: 'teal',
    label: 'Ocean Teal',
    swatchTop: 'bg-[#0F766E]',
    swatchBottom: 'bg-[#99E2DC]',
    metaThemeColor: '#E1F2F4',
    pageBg: 'bg-gradient-to-b from-[#E7F4F5] to-[#F4FAFA] dark:from-[#081519] dark:to-[#050D10]',
    topRibbon: 'bg-[#0F766E] dark:bg-[#2DD4BF]',
    headerBar:
      'bg-gradient-to-b from-[#E1F2F4] to-[#F2FAFB] dark:from-[#0E272D] dark:to-[#091A1F] border-b border-[#C1DFE2] dark:border-[#193B43] shadow-[0_1px_3px_rgba(14,65,75,0.06)] dark:shadow-[0_1px_4px_rgba(0,0,0,0.3)]',
    headerTitle: 'text-[#0E414B] dark:text-[#F0FDFA]',
    ...createHeaderButtons(
      'border-[#B8D8DC] dark:border-white/15 bg-white/85 dark:bg-white/10 text-[#1B515C] dark:text-[#D5ECEF] hover:bg-white dark:hover:bg-white/20 hover:border-[#7FBAC2] hover:text-[#0E414B] dark:hover:text-white focus-visible:outline-[#0F766E] dark:focus-visible:outline-[#5EEAD4]',
      'border-[#2FA8A0]/70 dark:border-[#5EEAD4]/55 bg-[#D2F1EF] dark:bg-[#14B8A6]/20 text-[#115E59] dark:text-[#F0FDFA] hover:bg-[#BEE9E6] dark:hover:bg-[#14B8A6]/30 focus-visible:outline-[#0F766E] dark:focus-visible:outline-[#5EEAD4]',
    ),
    cardFrame:
      'bg-white dark:bg-[#0B171A] border border-[#C3DFE2] dark:border-[#193A42] shadow-[0_4px_16px_rgba(14,65,75,0.07)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.35)]',
    leftPaneDividerBorder: 'border-[#C7E2E5] dark:border-[#193A42]',
    splitDividerIdle:
      'bg-[#CEE4E7] dark:bg-[#193A42] hover:bg-[#93C5CC] dark:hover:bg-[#275A66]',
    splitDividerActive: 'bg-[#0D9488]/35 dark:bg-[#2DD4BF]/40',
    splitDividerHandle:
      'bg-[#6799A1] dark:bg-[#467A83] group-hover:bg-[#11505C] dark:group-hover:bg-[#5EEAD4]',
    panel: TEAL_PANEL,
    drawerShell:
      'bg-[#F6FAFA] dark:bg-[#0B171A] border-l border-[#C1DFE2] dark:border-[#193B43]',
    drawerHeader:
      'bg-gradient-to-b from-[#E1F2F4] to-[#F2FAFB] dark:from-[#0E272D] dark:to-[#091A1F] border-b border-[#C1DFE2] dark:border-[#193B43]',
    drawerIcon: 'text-[#0F766E] dark:text-[#5EEAD4]',
    drawerTitle: 'text-[#0E414B] dark:text-white',
    drawerSaveButton:
      'border-[#7DCAC3] dark:border-[#5EEAD4]/40 bg-white/90 dark:bg-white/12 text-[#115E59] dark:text-[#F0FDFA] hover:bg-white dark:hover:bg-white/22 focus-visible:outline-[#0F766E] dark:focus-visible:outline-[#5EEAD4]',
    drawerCloseButton:
      'text-[#3B646C] dark:text-[#CBD5E1] hover:bg-white/80 dark:hover:bg-white/15 hover:text-[#0E414B] dark:hover:text-white focus-visible:outline-[#0F766E] dark:focus-visible:outline-[#5EEAD4]',
    drawerCard:
      'border-[#CEE3E6] dark:border-[#1C3E47] bg-white dark:bg-[#102227] hover:border-[#7FBAC2] dark:hover:border-[#2F6A78] hover:bg-[#F9FDFD] dark:hover:bg-[#142B32]',
    drawerFooter:
      'border-[#CEE3E6] dark:border-[#193B43] bg-[#EAF5F6] dark:bg-[#081215]',
    modalBox: 'bg-white dark:bg-[#0B171A] border-[#C1DFE2] dark:border-[#193B43]',
    modalTitle: 'text-[#0E414B] dark:text-[#F0FDFA]',
    modalButton: 'bg-[#0F6962] hover:bg-[#0B534D]',
  },

  indigo: {
    id: 'indigo',
    label: 'Royal Indigo',
    swatchTop: 'bg-[#4338CA]',
    swatchBottom: 'bg-[#BFC6F7]',
    metaThemeColor: '#E8EBFA',
    pageBg: 'bg-gradient-to-b from-[#ECEFFA] to-[#F6F7FC] dark:from-[#0B0D1F] dark:to-[#070814]',
    topRibbon: 'bg-[#4338CA] dark:bg-[#818CF8]',
    headerBar:
      'bg-gradient-to-b from-[#E8EBFA] to-[#F5F6FD] dark:from-[#171A38] dark:to-[#101228] border-b border-[#CCD2EE] dark:border-[#272C57] shadow-[0_1px_3px_rgba(35,40,99,0.06)] dark:shadow-[0_1px_4px_rgba(0,0,0,0.3)]',
    headerTitle: 'text-[#232863] dark:text-[#EEF2FF]',
    ...createHeaderButtons(
      'border-[#C4CAE8] dark:border-white/15 bg-white/85 dark:bg-white/10 text-[#333A73] dark:text-[#DDE1F7] hover:bg-white dark:hover:bg-white/20 hover:border-[#949FD8] hover:text-[#232863] dark:hover:text-white focus-visible:outline-[#4338CA] dark:focus-visible:outline-[#A5B4FC]',
      'border-[#7882DF]/75 dark:border-[#A5B4FC]/55 bg-[#DDE1FA] dark:bg-[#6366F1]/25 text-[#3730A3] dark:text-[#EEF2FF] hover:bg-[#CFD5F8] dark:hover:bg-[#6366F1]/35 focus-visible:outline-[#4338CA] dark:focus-visible:outline-[#A5B4FC]',
    ),
    cardFrame:
      'bg-white dark:bg-[#0F1124] border border-[#CDD3EE] dark:border-[#262B54] shadow-[0_4px_16px_rgba(35,40,99,0.07)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.35)]',
    leftPaneDividerBorder: 'border-[#D3D8F0] dark:border-[#262B54]',
    splitDividerIdle:
      'bg-[#D6DBF0] dark:bg-[#262B54] hover:bg-[#A6B0DF] dark:hover:bg-[#3B4380]',
    splitDividerActive: 'bg-[#4F46E5]/35 dark:bg-[#818CF8]/40',
    splitDividerHandle:
      'bg-[#7D85B8] dark:bg-[#586199] group-hover:bg-[#2B3175] dark:group-hover:bg-[#A5B4FC]',
    panel: INDIGO_PANEL,
    drawerShell:
      'bg-[#F8F9FD] dark:bg-[#0F1124] border-l border-[#CCD2EE] dark:border-[#272C57]',
    drawerHeader:
      'bg-gradient-to-b from-[#E8EBFA] to-[#F5F6FD] dark:from-[#171A38] dark:to-[#101228] border-b border-[#CCD2EE] dark:border-[#272C57]',
    drawerIcon: 'text-[#4338CA] dark:text-[#A5B4FC]',
    drawerTitle: 'text-[#232863] dark:text-white',
    drawerSaveButton:
      'border-[#9FA7E6] dark:border-[#A5B4FC]/40 bg-white/90 dark:bg-white/12 text-[#3730A3] dark:text-[#EEF2FF] hover:bg-white dark:hover:bg-white/22 focus-visible:outline-[#4338CA] dark:focus-visible:outline-[#A5B4FC]',
    drawerCloseButton:
      'text-[#4C5280] dark:text-[#CBD5E1] hover:bg-white/80 dark:hover:bg-white/15 hover:text-[#232863] dark:hover:text-white focus-visible:outline-[#4338CA] dark:focus-visible:outline-[#A5B4FC]',
    drawerCard:
      'border-[#D6DBF0] dark:border-[#292F5C] bg-white dark:bg-[#151833] hover:border-[#949FD8] dark:hover:border-[#495299] hover:bg-[#FAFBFF] dark:hover:bg-[#1B1F42]',
    drawerFooter:
      'border-[#D6DBF0] dark:border-[#272C57] bg-[#EEF0FA] dark:bg-[#0B0D1D]',
    modalBox: 'bg-white dark:bg-[#0F1124] border-[#CCD2EE] dark:border-[#272C57]',
    modalTitle: 'text-[#232863] dark:text-[#EEF2FF]',
    modalButton: 'bg-[#3730A3] hover:bg-[#2E278A]',
  },

  terracotta: {
    id: 'terracotta',
    label: 'Warm Terracotta',
    swatchTop: 'bg-[#B84A27]',
    swatchBottom: 'bg-[#EBC4B3]',
    metaThemeColor: '#F6E8E1',
    pageBg: 'bg-gradient-to-b from-[#F6ECE7] to-[#FBF7F5] dark:from-[#160D0A] dark:to-[#0E0806]',
    topRibbon: 'bg-[#B84A27] dark:bg-[#FB923C]',
    headerBar:
      'bg-gradient-to-b from-[#F6E8E1] to-[#FCF5F2] dark:from-[#2B1912] dark:to-[#1E110C] border-b border-[#E3CBC0] dark:border-[#3F251C] shadow-[0_1px_3px_rgba(87,37,19,0.06)] dark:shadow-[0_1px_4px_rgba(0,0,0,0.3)]',
    headerTitle: 'text-[#572513] dark:text-[#FFF7ED]',
    ...createHeaderButtons(
      'border-[#DCC2B6] dark:border-white/15 bg-white/85 dark:bg-white/10 text-[#663421] dark:text-[#EDDCD5] hover:bg-white dark:hover:bg-white/20 hover:border-[#C29682] hover:text-[#572513] dark:hover:text-white focus-visible:outline-[#C2410C] dark:focus-visible:outline-[#FB923C]',
      'border-[#D9825B]/75 dark:border-[#FB923C]/55 bg-[#F5DDD1] dark:bg-[#EA580C]/20 text-[#9A3412] dark:text-[#FFF7ED] hover:bg-[#EED0C0] dark:hover:bg-[#EA580C]/30 focus-visible:outline-[#C2410C] dark:focus-visible:outline-[#FB923C]',
    ),
    cardFrame:
      'bg-white dark:bg-[#17110F] border border-[#E2CBBF] dark:border-[#3D241B] shadow-[0_4px_16px_rgba(87,37,19,0.07)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.35)]',
    leftPaneDividerBorder: 'border-[#E6D1C6] dark:border-[#3D241B]',
    splitDividerIdle:
      'bg-[#E6D5CC] dark:bg-[#3D241B] hover:bg-[#CAA897] dark:hover:bg-[#613A2C]',
    splitDividerActive: 'bg-[#C2410C]/35 dark:bg-[#FB923C]/40',
    splitDividerHandle:
      'bg-[#A88270] dark:bg-[#825B4A] group-hover:bg-[#6E3019] dark:group-hover:bg-[#FDBA74]',
    panel: TERRACOTTA_PANEL,
    drawerShell:
      'bg-[#FBF8F6] dark:bg-[#17110F] border-l border-[#E3CBC0] dark:border-[#3F251C]',
    drawerHeader:
      'bg-gradient-to-b from-[#F6E8E1] to-[#FCF5F2] dark:from-[#2B1912] dark:to-[#1E110C] border-b border-[#E3CBC0] dark:border-[#3F251C]',
    drawerIcon: 'text-[#B84A27] dark:text-[#FDBA74]',
    drawerTitle: 'text-[#572513] dark:text-white',
    drawerSaveButton:
      'border-[#DBA992] dark:border-[#FB923C]/40 bg-white/90 dark:bg-white/12 text-[#8C3315] dark:text-[#FFF7ED] hover:bg-white dark:hover:bg-white/22 focus-visible:outline-[#C2410C] dark:focus-visible:outline-[#FB923C]',
    drawerCloseButton:
      'text-[#734C3C] dark:text-[#CBD5E1] hover:bg-white/80 dark:hover:bg-white/15 hover:text-[#572513] dark:hover:text-white focus-visible:outline-[#C2410C] dark:focus-visible:outline-[#FB923C]',
    drawerCard:
      'border-[#E6D4CB] dark:border-[#3D251C] bg-white dark:bg-[#211713] hover:border-[#C29682] dark:hover:border-[#6B4132] hover:bg-[#FFFCFA] dark:hover:bg-[#291D18]',
    drawerFooter:
      'border-[#E6D4CB] dark:border-[#3F251C] bg-[#F6ECE7] dark:bg-[#120D0B]',
    modalBox: 'bg-white dark:bg-[#17110F] border-[#E3CBC0] dark:border-[#3F251C]',
    modalTitle: 'text-[#572513] dark:text-[#FFF7ED]',
    modalButton: 'bg-[#9E3D1E] hover:bg-[#823016]',
  },

  slate: {
    id: 'slate',
    label: 'Graphite Slate',
    swatchTop: 'bg-[#334155]',
    swatchBottom: 'bg-[#CBD5E1]',
    metaThemeColor: '#E9EDF2',
    pageBg: 'bg-gradient-to-b from-[#EDF0F4] to-[#F7F8FA] dark:from-[#0B0F14] dark:to-[#07090D]',
    topRibbon: 'bg-[#334155] dark:bg-[#94A3B8]',
    headerBar:
      'bg-gradient-to-b from-[#E9EDF2] to-[#F5F7FA] dark:from-[#181F29] dark:to-[#11161E] border-b border-[#CFD6DF] dark:border-[#293342] shadow-[0_1px_3px_rgba(15,23,42,0.06)] dark:shadow-[0_1px_4px_rgba(0,0,0,0.3)]',
    headerTitle: 'text-[#0F172A] dark:text-[#F8FAFC]',
    ...createHeaderButtons(
      'border-[#C8D0DC] dark:border-white/15 bg-white/85 dark:bg-white/10 text-[#334155] dark:text-[#E2E8F0] hover:bg-white dark:hover:bg-white/20 hover:border-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white focus-visible:outline-[#475569] dark:focus-visible:outline-[#94A3B8]',
      'border-[#64748B]/70 dark:border-[#94A3B8]/55 bg-[#DDE3EC] dark:bg-[#64748B]/30 text-[#1E293B] dark:text-[#F8FAFC] hover:bg-[#CFD7E3] dark:hover:bg-[#64748B]/40 focus-visible:outline-[#475569] dark:focus-visible:outline-[#94A3B8]',
    ),
    cardFrame:
      'bg-white dark:bg-[#10141A] border border-[#D0D7E0] dark:border-[#273140] shadow-[0_4px_16px_rgba(15,23,42,0.07)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.35)]',
    leftPaneDividerBorder: 'border-[#D6DCE5] dark:border-[#273140]',
    splitDividerIdle:
      'bg-[#D8DFE8] dark:bg-[#273140] hover:bg-[#AAB6C6] dark:hover:bg-[#3F4E63]',
    splitDividerActive: 'bg-[#475569]/35 dark:bg-[#94A3B8]/40',
    splitDividerHandle:
      'bg-[#808E9F] dark:bg-[#5E6D82] group-hover:bg-[#1E293B] dark:group-hover:bg-[#CBD5E1]',
    panel: SLATE_PANEL,
    drawerShell:
      'bg-[#F8F9FB] dark:bg-[#10141A] border-l border-[#CFD6DF] dark:border-[#293342]',
    drawerHeader:
      'bg-gradient-to-b from-[#E9EDF2] to-[#F5F7FA] dark:from-[#181F29] dark:to-[#11161E] border-b border-[#CFD6DF] dark:border-[#293342]',
    drawerIcon: 'text-[#334155] dark:text-[#CBD5E1]',
    drawerTitle: 'text-[#0F172A] dark:text-white',
    drawerSaveButton:
      'border-[#94A3B8] dark:border-[#94A3B8]/40 bg-white/90 dark:bg-white/12 text-[#1E293B] dark:text-[#F8FAFC] hover:bg-white dark:hover:bg-white/22 focus-visible:outline-[#475569] dark:focus-visible:outline-[#94A3B8]',
    drawerCloseButton:
      'text-[#4B586A] dark:text-[#CBD5E1] hover:bg-white/80 dark:hover:bg-white/15 hover:text-[#0F172A] dark:hover:text-white focus-visible:outline-[#475569] dark:focus-visible:outline-[#94A3B8]',
    drawerCard:
      'border-[#D8DFE7] dark:border-[#2A3443] bg-white dark:bg-[#161C25] hover:border-[#94A3B8] dark:hover:border-[#4B5A70] hover:bg-[#FAFBFC] dark:hover:bg-[#1D2430]',
    drawerFooter:
      'border-[#D8DFE7] dark:border-[#293342] bg-[#EEF1F5] dark:bg-[#0C1016]',
    modalBox: 'bg-white dark:bg-[#10141A] border-[#CFD6DF] dark:border-[#293342]',
    modalTitle: 'text-[#0F172A] dark:text-[#F8FAFC]',
    modalButton: 'bg-[#334155] hover:bg-[#1E293B]',
  },

  olive: {
    id: 'olive',
    label: 'Botanical Olive',
    swatchTop: 'bg-[#5B6E24]',
    swatchBottom: 'bg-[#C8D9A2]',
    metaThemeColor: '#ECF1DF',
    pageBg: 'bg-gradient-to-b from-[#F0F4E6] to-[#F8FAF3] dark:from-[#10140A] dark:to-[#090C06]',
    topRibbon: 'bg-[#5B6E24] dark:bg-[#A3E635]',
    headerBar:
      'bg-gradient-to-b from-[#ECF1DF] to-[#F7F9F1] dark:from-[#1E2414] dark:to-[#151A0E] border-b border-[#D1DBBC] dark:border-[#303920] shadow-[0_1px_3px_rgba(48,61,20,0.06)] dark:shadow-[0_1px_4px_rgba(0,0,0,0.3)]',
    headerTitle: 'text-[#303D14] dark:text-[#F7FEE7]',
    ...createHeaderButtons(
      'border-[#C8D4B0] dark:border-white/15 bg-white/85 dark:bg-white/10 text-[#425023] dark:text-[#DFE8CE] hover:bg-white dark:hover:bg-white/20 hover:border-[#9EB378] hover:text-[#303D14] dark:hover:text-white focus-visible:outline-[#4D7C0F] dark:focus-visible:outline-[#A3E635]',
      'border-[#84A940]/75 dark:border-[#A3E635]/55 bg-[#E2EDC9] dark:bg-[#84CC16]/20 text-[#3F6212] dark:text-[#F7FEE7] hover:bg-[#D5E5B4] dark:hover:bg-[#84CC16]/30 focus-visible:outline-[#4D7C0F] dark:focus-visible:outline-[#A3E635]',
    ),
    cardFrame:
      'bg-white dark:bg-[#12150D] border border-[#D2DCBC] dark:border-[#2E371F] shadow-[0_4px_16px_rgba(48,61,20,0.07)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.35)]',
    leftPaneDividerBorder: 'border-[#D7E0C4] dark:border-[#2E371F]',
    splitDividerIdle:
      'bg-[#DAE2C9] dark:bg-[#2E371F] hover:bg-[#B2C293] dark:hover:bg-[#495732]',
    splitDividerActive: 'bg-[#65A30D]/35 dark:bg-[#A3E635]/40',
    splitDividerHandle:
      'bg-[#8A9A6B] dark:bg-[#66754B] group-hover:bg-[#3D4D1A] dark:group-hover:bg-[#BEF264]',
    panel: OLIVE_PANEL,
    drawerShell:
      'bg-[#F9FAF5] dark:bg-[#12150D] border-l border-[#D1DBBC] dark:border-[#303920]',
    drawerHeader:
      'bg-gradient-to-b from-[#ECF1DF] to-[#F7F9F1] dark:from-[#1E2414] dark:to-[#151A0E] border-b border-[#D1DBBC] dark:border-[#303920]',
    drawerIcon: 'text-[#5B6E24] dark:text-[#BEF264]',
    drawerTitle: 'text-[#303D14] dark:text-white',
    drawerSaveButton:
      'border-[#ADC284] dark:border-[#A3E635]/40 bg-white/90 dark:bg-white/12 text-[#3F6212] dark:text-[#F7FEE7] hover:bg-white dark:hover:bg-white/22 focus-visible:outline-[#4D7C0F] dark:focus-visible:outline-[#A3E635]',
    drawerCloseButton:
      'text-[#556339] dark:text-[#CBD5E1] hover:bg-white/80 dark:hover:bg-white/15 hover:text-[#303D14] dark:hover:text-white focus-visible:outline-[#4D7C0F] dark:focus-visible:outline-[#A3E635]',
    drawerCard:
      'border-[#D9E2C7] dark:border-[#303921] bg-white dark:bg-[#1A1F13] hover:border-[#9EB378] dark:hover:border-[#536339] hover:bg-[#FCFDF9] dark:hover:bg-[#212718]',
    drawerFooter:
      'border-[#D9E2C7] dark:border-[#303920] bg-[#EFF4E4] dark:bg-[#0E110A]',
    modalBox: 'bg-white dark:bg-[#12150D] border-[#D1DBBC] dark:border-[#303920]',
    modalTitle: 'text-[#303D14] dark:text-[#F7FEE7]',
    modalButton: 'bg-[#4E601D] hover:bg-[#3E4D16]',
  },

  crimson: {
    id: 'crimson',
    label: 'Garnet Ruby',
    swatchTop: 'bg-[#A1233D]',
    swatchBottom: 'bg-[#EBB8C2]',
    metaThemeColor: '#F6E6E9',
    pageBg: 'bg-gradient-to-b from-[#F6EBED] to-[#FBF6F7] dark:from-[#160A0D] dark:to-[#0E0608]',
    topRibbon: 'bg-[#A1233D] dark:bg-[#FB7185]',
    headerBar:
      'bg-gradient-to-b from-[#F6E6E9] to-[#FCF4F6] dark:from-[#2B1218] dark:to-[#1E0D11] border-b border-[#E3C8CE] dark:border-[#3F1D24] shadow-[0_1px_3px_rgba(84,22,33,0.06)] dark:shadow-[0_1px_4px_rgba(0,0,0,0.3)]',
    headerTitle: 'text-[#541621] dark:text-[#FFF1F2]',
    ...createHeaderButtons(
      'border-[#DCBDC4] dark:border-white/15 bg-white/85 dark:bg-white/10 text-[#662632] dark:text-[#EDD6DB] hover:bg-white dark:hover:bg-white/20 hover:border-[#C28D98] hover:text-[#541621] dark:hover:text-white focus-visible:outline-[#BE123C] dark:focus-visible:outline-[#FB7185]',
      'border-[#D46E82]/75 dark:border-[#FB7185]/55 bg-[#F5D8DE] dark:bg-[#F43F5E]/20 text-[#9F1239] dark:text-[#FFF1F2] hover:bg-[#EEC9D1] dark:hover:bg-[#F43F5E]/30 focus-visible:outline-[#BE123C] dark:focus-visible:outline-[#FB7185]',
    ),
    cardFrame:
      'bg-white dark:bg-[#170F12] border border-[#E2C8CE] dark:border-[#3D1C23] shadow-[0_4px_16px_rgba(84,22,33,0.07)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.35)]',
    leftPaneDividerBorder: 'border-[#E6CFD4] dark:border-[#3D1C23]',
    splitDividerIdle:
      'bg-[#E6D3D7] dark:bg-[#3D1C23] hover:bg-[#CAA2AB] dark:hover:bg-[#612E39]',
    splitDividerActive: 'bg-[#BE123C]/35 dark:bg-[#FB7185]/40',
    splitDividerHandle:
      'bg-[#A87A84] dark:bg-[#82525C] group-hover:bg-[#6B1D2B] dark:group-hover:bg-[#FDA4AF]',
    panel: CRIMSON_PANEL,
    drawerShell:
      'bg-[#FBF7F8] dark:bg-[#170F12] border-l border-[#E3C8CE] dark:border-[#3F1D24]',
    drawerHeader:
      'bg-gradient-to-b from-[#F6E6E9] to-[#FCF4F6] dark:from-[#2B1218] dark:to-[#1E0D11] border-b border-[#E3C8CE] dark:border-[#3F1D24]',
    drawerIcon: 'text-[#A1233D] dark:text-[#FDA4AF]',
    drawerTitle: 'text-[#541621] dark:text-white',
    drawerSaveButton:
      'border-[#DBA0AD] dark:border-[#FB7185]/40 bg-white/90 dark:bg-white/12 text-[#8F1B34] dark:text-[#FFF1F2] hover:bg-white dark:hover:bg-white/22 focus-visible:outline-[#BE123C] dark:focus-visible:outline-[#FB7185]',
    drawerCloseButton:
      'text-[#73424B] dark:text-[#CBD5E1] hover:bg-white/80 dark:hover:bg-white/15 hover:text-[#541621] dark:hover:text-white focus-visible:outline-[#BE123C] dark:focus-visible:outline-[#FB7185]',
    drawerCard:
      'border-[#E6D2D6] dark:border-[#3D1D24] bg-white dark:bg-[#211418] hover:border-[#C28D98] dark:hover:border-[#6B3240] hover:bg-[#FFFBFC] dark:hover:bg-[#29191E]',
    drawerFooter:
      'border-[#E6D2D6] dark:border-[#3F1D24] bg-[#F6EAEC] dark:bg-[#120B0D]',
    modalBox: 'bg-white dark:bg-[#170F12] border-[#E3C8CE] dark:border-[#3F1D24]',
    modalTitle: 'text-[#541621] dark:text-[#FFF1F2]',
    modalButton: 'bg-[#8F1E36] hover:bg-[#75172B]',
  },
};

export const COLOR_THEME_LIST: ColorThemeConfig[] = [
  COLOR_THEMES.sage,
  COLOR_THEMES.blue,
  COLOR_THEMES.wine,
  COLOR_THEMES.ochre,
  COLOR_THEMES.teal,
  COLOR_THEMES.indigo,
  COLOR_THEMES.terracotta,
  COLOR_THEMES.slate,
  COLOR_THEMES.olive,
  COLOR_THEMES.crimson,
];

export function isColorThemeId(value: unknown): value is ColorThemeId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(COLOR_THEMES, value);
}

export function getThemeConfig(id: unknown): ColorThemeConfig {
  return isColorThemeId(id) ? COLOR_THEMES[id] : COLOR_THEMES[DEFAULT_COLOR_THEME];
}

/**
 * Picks a random color theme from all 10 palettes. When `excludeId` is provided,
 * avoids picking the same theme twice in a row on refresh.
 */
export function pickRandomColorTheme(
  excludeId?: ColorThemeId | null,
  randomFn: () => number = Math.random,
): ColorThemeId {
  const candidates =
    excludeId && COLOR_THEME_LIST.length > 1
      ? COLOR_THEME_LIST.filter((theme) => theme.id !== excludeId)
      : COLOR_THEME_LIST;
  const raw = randomFn();
  const clamped = Number.isFinite(raw) ? Math.min(Math.max(raw, 0), 0.9999999) : 0;
  const index = Math.floor(clamped * candidates.length);
  return candidates[index]?.id ?? DEFAULT_COLOR_THEME;
}
