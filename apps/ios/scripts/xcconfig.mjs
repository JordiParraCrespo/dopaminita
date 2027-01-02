/** Each `IOS_*` of the `.env`, and what the project calls it. */
const SETTINGS = {
  IOS_TEAM_ID: 'DEVELOPMENT_TEAM',
  IOS_BUNDLE_ID: 'DOPAMINITA_BUNDLE_ID',
  IOS_API_URL: 'DOPAMINITA_API_URL',
  IOS_WEB_URL: 'DOPAMINITA_WEB_URL',
};

/** What is not set stays as `App.xcconfig` has it. */
export function localConfig(env) {
  const lines = Object.entries(SETTINGS)
    .filter(([name]) => env[name]?.trim())
    // Two slashes start a comment there, and nothing between them keeps them apart.
    .map(([name, setting]) => `${setting} = ${env[name].trim().replaceAll('//', '/$()/')}\n`);
  return `// Written by scripts/project.mjs from the root .env. Do not edit.\n${lines.join('')}`;
}
