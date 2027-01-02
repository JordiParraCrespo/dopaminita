import { createFileRoute } from '@tanstack/react-router';
import { ChatScreen } from '@/features/locks/screens/chat';

export const Route = createFileRoute('/_authenticated/home')({ component: ChatPage });

function ChatPage() {
  return <ChatScreen />;
}
