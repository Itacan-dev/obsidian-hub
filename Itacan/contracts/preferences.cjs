// Concrete identities. Candidate themes are available for developer review.
const themes = {
  'Classic Light': {scheme:'light'},
  'Classic Dark': {scheme:'dark'},
  'Forest Light': {scheme:'light', candidate:true},
  'Forest Dark': {scheme:'dark', candidate:true}
};
const defaults = {
  theme:'Classic Light', accent:'Theme default', textSize:'Standard', density:'Comfortable', motion:'System',
  readingWidth:'Standard', editorMode:'read', saveMode:'auto',
  projectSort:'Custom', homeTaskGrouping:'No grouping', workspaceTaskGrouping:'No grouping', filesPreviewOpen:true
};
const choices = {
  theme:Object.keys(themes).filter(name=>!themes[name].candidate), accent:['Theme default','Forest','Blue','Plum','Amber'],
  textSize:['Standard','Large','Extra large'], density:['Comfortable','Compact'],
  motion:['System','Reduced'], readingWidth:['Standard','Wide','Narrow'],
  editorMode:['live','source','read'], saveMode:['auto','manual'],
  projectSort:['Custom','Recently accessed','Alphabetical','Category'],
  homeTaskGrouping:['No grouping','Due date','Workspace'], workspaceTaskGrouping:['No grouping','Due date']
};
const shortcuts = {
  quickAdd:['Quick Add','Mod+Shift+Space'], save:['Save document','Mod+S'],
  closeTab:['Close tab','Mod+W'], nextTab:['Next tab','Ctrl+Tab'],
  previousTab:['Previous tab','Ctrl+Shift+Tab'], settings:['Open settings','Mod+,']
};
const periods = ['Morning','Afternoon','Evening','Night'];
const coverArt = ['horizon','project','knowledge','research','explorations','inspiration'];
// Old Settings saved Forest even when the user never touched the accent picker.
function migrateAppearance(settings, systemIsDark) {
  if (!settings || (settings.theme && !['system','light','dark'].includes(settings.theme))) return false;
  const mode = settings.theme || 'system';
  if (mode === 'system' && !systemIsDark) return false;
  settings.theme = (mode === 'system' ? systemIsDark() : mode === 'dark') ? 'Classic Dark' : 'Classic Light';
  settings.accent ??= defaults.accent;
  return true;
}
module.exports = { themes, migrateAppearance, defaults, choices, shortcuts, periods, coverArt };
