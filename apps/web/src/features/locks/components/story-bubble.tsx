import { Bubble } from '@dopaminita/design-system-web';
import { GuardianLine } from '@dopaminita/frontend-web';
import type { StoryLine } from '@/features/locks/lib/story';

export function StoryBubble({ line }: { line: StoryLine }) {
  if (line.guardian) {
    return (
      <GuardianLine name={line.guardian.name} character={line.guardian.character}>
        {line.text}
      </GuardianLine>
    );
  }
  return <Bubble side={line.from === 'me' ? 'me' : 'them'}>{line.text}</Bubble>;
}
