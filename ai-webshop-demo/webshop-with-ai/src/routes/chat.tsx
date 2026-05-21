import { createFileRoute } from '@tanstack/react-router'
import ChatbotWidget from '../features/chat/ui/ChatbotWidget'

export const Route = createFileRoute('/chat')({
  component: ChatScreen,
})

function ChatScreen() {
  return (
    <main className="chatbot-screen-page">
      <div className="page-wrap chatbot-screen-wrap">
        <ChatbotWidget mode="screen" />
      </div>
    </main>
  )
}
