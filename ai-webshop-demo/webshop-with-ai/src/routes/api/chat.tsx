import { createFileRoute } from '@tanstack/react-router'
import { createChatRouteHandlers } from '../../features/chat/server/chat-route.server'

export const Route = createFileRoute('/api/chat')({
  server: {
    handlers: createChatRouteHandlers(),
  },
})
