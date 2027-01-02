/**
 * Writes what the iPhone app shares with the rest of the repository:
 *
 * - the words, from `packages/translations`, only those its Swift asks for;
 * - the limits, the services and the plush friends, from `packages/shared`;
 * - the marks of the services, from the web kit.
 *
 * `--check` writes nothing and fails when a file is out of date, or when the
 * Swift asks for words that one of the languages does not have.
 */
import { existsSync, globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BRAND_PATHS,
  SERVICE_GLYPHS,
} from '../../../packages/frontend/design-system/web/src/lib/glyphs.ts';
import * as shared from '../../../packages/shared/src/constants/lock.ts';
import { glyphCatalog, tileColors } from './glyphs.mjs';
import { pickNames, pickWords } from './words.mjs';

const ios = join(dirname(fileURLToPath(import.meta.url)), '..');
const repo = join(ios, '../..');
const generated = 'Kit/Sources/DopaminitaKit/Generated';
const LOCALES = ['en', 'es'];

const swift = globSync('{App,Shared,Extensions,Kit/Sources}/**/*.swift', { cwd: ios })
  .filter((file) => !file.startsWith(generated))
  .map((file) => readFileSync(join(ios, file), 'utf8'))
  .join('\n');

const files = new Map();

for (const locale of LOCALES) {
  const words = JSON.parse(
    readFileSync(join(repo, `packages/translations/${locale}/index.json`), 'utf8'),
  );
  const { picked, missing: unsaid } = pickWords(swift, words);
  const { names, missing: unnamed } = pickNames(swift, words);
  const missing = [...unsaid, ...unnamed];
  if (missing.length > 0) {
    console.error(`${locale} has no words for:\n${missing.map((key) => `  ${key}`).join('\n')}`);
    process.exitCode = 1;
  }
  files.set(
    `Kit/Sources/DopaminitaKit/Resources/${locale}.json`,
    `${JSON.stringify(picked, null, 2)}\n`,
  );
  files.set(
    `Shared/Resources/${locale}.lproj/Localizable.strings`,
    names.map(([key, text]) => `${JSON.stringify(key)} = ${JSON.stringify(text)};\n`).join(''),
  );
}

const lines = (list, line) => list.map(line).join('\n');
const quoted = (list) => list.map((item) => `"${item}"`).join(', ');
const { LOCK_LIMITS: limits } = shared;

files.set(
  `${generated}/Shared.swift`,
  `// Written by apps/ios/scripts/resources.mjs from packages/shared. Do not edit.

public enum Limits {
  public static let openMinutes = [${shared.OPEN_MINUTES.join(', ')}]
  public static let guardians = ${limits.MAX_GUARDIANS}
  public static let blocks = ${limits.MAX_BLOCKS}
  public static let domainsPerBlock = ${limits.MAX_DOMAINS_PER_BLOCK}
  public static let pinLength = ${limits.PIN_LENGTH}
  public static let changeMinutes = ${limits.CHANGE_MINUTES}
  public static let aloneAfterHours = ${limits.ALONE_AFTER_HOURS}
}

/// What people usually want out of reach, and what they named themselves.
public enum Service: String, Codable, CaseIterable, Sendable {
${lines([...shared.SERVICE_KEYS, shared.CUSTOM_SERVICE], (key) => `  case ${key}`)}

  /// Those with a name of their own.
  public static let known: [Service] = allCases.filter { $0 != .${shared.CUSTOM_SERVICE} }

  /// A service this version has never heard of is still something to keep shut.
  public init(from decoder: any Decoder) throws {
    let key = try decoder.singleValueContainer().decode(String.self)
    self = Service(rawValue: key) ?? .${shared.CUSTOM_SERVICE}
  }

  /// Empty for what people named themselves.
  public var name: String {
    switch self {
${lines(shared.SERVICE_KEYS, (key) => `    case .${key}: "${shared.SERVICES[key].name}"`)}
    case .${shared.CUSTOM_SERVICE}: ""
    }
  }

  public var domains: [String] {
    switch self {
${lines(shared.SERVICE_KEYS, (key) => `    case .${key}: [${quoted(shared.SERVICES[key].domains)}]`)}
    case .${shared.CUSTOM_SERVICE}: []
    }
  }
}

extension Plush {
  public static let all: [Plush] = [${quoted(shared.GUARDIAN_CHARACTERS)}]
    .map(Plush.init(rawValue:))
}

/// What a guardian can answer with one tap when they say no.
public let declineReplies: Set<String> = [${quoted(shared.DECLINE_REPLIES)}]
`,
);

const swiftColor = (hex) => `0x${hex.slice(1).toUpperCase()}`;

files.set(
  `${generated}/Looks.swift`,
  `// Written by apps/ios/scripts/resources.mjs from the web kit. Do not edit.

/// The colours a service is told apart by. They belong to their owners.
extension Service {
  /// One, or those of a gradient from the bottom left to the top right.
  public var tile: [UInt32] {
    switch self {
${lines(shared.SERVICE_KEYS, (key) => `    case .${key}: [${tileColors(SERVICE_GLYPHS[key].tile).map(swiftColor).join(', ')}]`)}
    case .${shared.CUSTOM_SERVICE}: [0x8E8E93]
    }
  }

  public var ink: UInt32 {
    switch self {
${lines(shared.SERVICE_KEYS, (key) => `    case .${key}: ${swiftColor(SERVICE_GLYPHS[key].ink)}`)}
    case .${shared.CUSTOM_SERVICE}: 0xFFFFFF
    }
  }
}
`,
);

const marks = {
  ...Object.fromEntries(shared.SERVICE_KEYS.map((key) => [key, SERVICE_GLYPHS[key].path])),
  whatsapp: BRAND_PATHS.whatsapp,
};

for (const [file, content] of glyphCatalog(marks)) {
  files.set(`App/Resources/Glyphs.xcassets/${file}`, content);
}

const check = process.argv.includes('--check');
const stale = globSync('App/Resources/Glyphs.xcassets/**/*.*', { cwd: ios })
  .filter((file) => !file.endsWith('.imageset') && !file.endsWith('.colorset'))
  .filter((file) => !files.has(file));
const outdated = [...files].filter(
  ([file, content]) =>
    !existsSync(join(ios, file)) || readFileSync(join(ios, file), 'utf8') !== content,
);

if (check) {
  for (const file of [...outdated.map(([file]) => file), ...stale]) {
    console.error(`${relative(repo, join(ios, file))} is out of date`);
  }
  if (outdated.length + stale.length > 0) {
    console.error('Run `pnpm --filter @dopaminita/ios resources`.');
    process.exitCode = 1;
  }
} else {
  for (const file of stale) rmSync(join(ios, file));
  for (const [file, content] of outdated) {
    mkdirSync(dirname(join(ios, file)), { recursive: true });
    writeFileSync(join(ios, file), content);
  }
  console.log(`${files.size} files, ${outdated.length} written`);
}
