import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { dispatchChatbotSearch } from '../client/chat-events'
import { registerWebMCPTools } from '../client/webmcp-tools'

export default function WebMCPProvider() {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    const unregister = registerWebMCPTools({
      onSearch: (term) => {
        dispatchChatbotSearch(term)
      },
      onCartChange: async () => {
        await queryClient.invalidateQueries({ queryKey: ['cart'] })
      },
    })

    return unregister
  }, [queryClient])

  return null
}
