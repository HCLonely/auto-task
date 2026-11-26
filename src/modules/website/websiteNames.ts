// 匹配顺序与站点设置共用稳定标识，同一站点的多个域名共用一个选项。
export const websiteNames = [
  'FreeAnyWhere', 'GiveawaySu', 'Indiedb', 'Keyhub', 'Givekey', 'GiveeClub',
  'OpiumPulses', 'Keylol', 'Opquests', 'Gleam', 'SweepWidget', 'Setting',
  'History', 'GiveawayHopper', 'Prys', 'FreeRu'
] as const;

export const taskWebsiteNames = websiteNames.filter((name) => {
  return name !== 'Setting';
});
