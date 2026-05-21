import { Chat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import type {UIMessage} from 'ai';
import {
  CHAT_API_PATH

} from '../shared/chat-config'
import type {ChatConfigStatus} from '../shared/chat-config';

function getBaseUrl() {
  return import.meta.env.BASE_URL.replace(/\/$/, '')
}

export function getChatApiUrl() {
  return `${getBaseUrl()}${CHAT_API_PATH}`
}

export function createChatTransport() {
  return new DefaultChatTransport({
    api: getChatApiUrl(),
  })
}

export function createChatInstance(id: string) {
  return new Chat<UIMessage>({
    id,
    transport: createChatTransport(),
  })
}

export const sharedScreenChat = createChatInstance('webshop-assistant')

export async function fetchChatConfigStatus(): Promise<ChatConfigStatus> {
  const response = await fetch(getChatApiUrl(), {
    method: 'GET',
    headers: { accept: 'application/json' },
  })

  if (!response.ok) {
    throw new Error(`Request failed with ${response.status}`)
  }

  return (await response.json()) as ChatConfigStatus
}
