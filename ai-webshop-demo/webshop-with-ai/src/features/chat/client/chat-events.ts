export const CHATBOT_SEARCH_EVENT = 'chatbot-search'

export type ChatbotSearchDetail = {
  term: string
}

export function dispatchChatbotSearch(term: string) {
  if (typeof window === 'undefined') {
    return
  }

  window.dispatchEvent(
    new CustomEvent<ChatbotSearchDetail>(CHATBOT_SEARCH_EVENT, {
      detail: { term },
    }),
  )
}
