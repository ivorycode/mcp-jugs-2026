import { google } from '@ai-sdk/google'
import { json } from '@tanstack/react-start'
import { convertToModelMessages, stepCountIs, streamText } from 'ai'
import { chatGuard } from '../../../lib/chat-guard.server'
import {
  chatSystemPrompt,
  type ChatConfigStatus,
} from '../shared/chat-config'
import { shopAiTools } from './ai-tools.server'

function getChatConfigStatus(): ChatConfigStatus {
  return {
    configured: Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY),
    environment: process.env.NODE_ENV ?? 'development',
  }
}

export function createChatRouteHandlers() {
  return {
    GET: () => json(getChatConfigStatus()),
    POST: async ({ request }: { request: Request }) => {
      if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
        return json(
          {
            error:
              'GOOGLE_GENERATIVE_AI_API_KEY is missing. Configure the Gemini API key on the server.',
          },
          { status: 500 },
        )
      }

      const guardResult = await chatGuard.inspectRequest({
        request,
        tools: shopAiTools,
      })

      if (!guardResult.ok) {
        return json(
          { error: guardResult.error },
          { status: guardResult.status },
        )
      }

      try {
        const result = streamText({
          model: google('gemini-2.5-flash'),
          system: chatSystemPrompt,
          messages: await convertToModelMessages(
            guardResult.messages.map(({ id: _id, ...message }) => message),
            { tools: shopAiTools },
          ),
          tools: shopAiTools,
          stopWhen: stepCountIs(16),
          temperature: 0.2,
          abortSignal: guardResult.abortSignal,
        })

        return result.toUIMessageStreamResponse()
      } finally {
        guardResult.release()
      }
    },
  }
}
