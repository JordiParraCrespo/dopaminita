import { ChatFrame } from '@dopaminita/frontend-web';
import { Ask } from '@/features/locks/sections/ask';
import { ChatBadge } from '@/features/locks/sections/chat-badge';
import { ChatNow } from '@/features/locks/sections/chat-now';
import { Story } from '@/features/locks/sections/story';

/** Home: the lock as a chat with who keeps it. */
export function ChatScreen() {
  return (
    <ChatFrame badge={<ChatBadge />} composer={<Ask />}>
      <Story />
      <ChatNow />
    </ChatFrame>
  );
}
