import { useEffect, useMemo, useRef, useState } from 'react'
import type { Chat} from '@ai-sdk/react';
import { useChat } from '@ai-sdk/react'
import { useQueryClient } from '@tanstack/react-query'
import { useLocation } from '@tanstack/react-router'
import type { UIMessage } from 'ai'
import {
  MessageCircle,
  SendHorizonal,
  ShoppingCart,
  Sparkles,
  X,
} from 'lucide-react'
import type {
  AddArticleResult,
  CartSnapshotResult,
  SearchProductsResult,
  SendCartResult,
  ToolErrorResult,
} from '../shared/tool-result-types'
import { dispatchChatbotSearch } from '../client/chat-events'
import {
  createChatInstance,
  fetchChatConfigStatus,
  sharedScreenChat,
} from '../client/chat-client'
import {
  chatStarterPrompts as starterPrompts

} from '../shared/chat-config'
import type {ChatConfigStatus} from '../shared/chat-config';

const sharedScreenProcessedToolCallIds = new Set<string>()
const sharedScreenProcessedSearchToolCallIds = new Set<string>()

const moneyFormatter = new Intl.NumberFormat('de-CH', {
  style: 'currency',
  currency: 'CHF',
})

function formatMoney(value: number | null | undefined) {
  return moneyFormatter.format(value ?? 0)
}

function getArticleImageUrl(celumId: string | null | undefined) {
  if (!celumId) {
    return null
  }

  return `https://webshop.transgourmet.ch/shop/productimages/article/${celumId}.jpg`
}

type ChatPart = {
  type: string
  text?: string
  state?: string
  toolCallId?: string
  output?: unknown
  input?: Record<string, unknown>
  errorText?: string
}

type ChatbotWidgetMode = 'floating' | 'screen'

type ChatbotWidgetProps = {
  mode?: ChatbotWidgetMode
}

export default function ChatbotWidget({
  mode = 'floating',
}: ChatbotWidgetProps) {
  const isScreenMode = mode === 'screen'
  const pathname = useLocation({ select: (location) => location.pathname })
  const [isOpen, setIsOpen] = useState(isScreenMode)
  const [input, setInput] = useState('')
  const [chatConfigStatus, setChatConfigStatus] =
    useState<ChatConfigStatus | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const transcriptContentRef = useRef<HTMLDivElement | null>(null)
  const localChatRef = useRef<Chat<UIMessage> | null>(null)
  const processedToolCallIds = useRef(
    isScreenMode ? sharedScreenProcessedToolCallIds : new Set<string>(),
  )
  const processedSearchToolCallIds = useRef(
    isScreenMode ? sharedScreenProcessedSearchToolCallIds : new Set<string>(),
  )
  const queryClient = useQueryClient()

  if (localChatRef.current === null) {
    localChatRef.current = createChatInstance(`webshop-assistant-${mode}`)
  }

  const { messages, sendMessage, setMessages, status, error } = useChat({
    chat: isScreenMode ? sharedScreenChat : localChatRef.current,
  })

  const hasMessages = messages.length > 0
  const isBusy = status === 'submitted' || status === 'streaming'
  const isMissingGeminiKeyInDev =
    import.meta.env.DEV && chatConfigStatus?.configured === false
  const isInputDisabled = isMissingGeminiKeyInDev

  const scrollChatToBottom = () => {
    const scrollElement = scrollRef.current

    if (!scrollElement) {
      return
    }

    scrollElement.scrollTop = scrollElement.scrollHeight
  }

  useEffect(() => {
    if (!import.meta.env.DEV) {
      return
    }

    let cancelled = false

    async function loadChatConfigStatus() {
      try {
        const payload = await fetchChatConfigStatus()

        if (cancelled) {
          return
        }

        setChatConfigStatus(payload)
      } catch {
        // keep quiet in the UI if the check fails
      }
    }

    void loadChatConfigStatus()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    scrollChatToBottom()
  }, [messages, isBusy])

  useEffect(() => {
    const scrollElement = scrollRef.current
    const contentElement = transcriptContentRef.current

    if (!scrollElement || !contentElement) {
      return
    }

    const resizeObserver = new ResizeObserver(() => {
      scrollChatToBottom()
    })

    resizeObserver.observe(contentElement)

    return () => {
      resizeObserver.disconnect()
    }
  }, [])

  useEffect(() => {
    let shouldRefreshCart = false
    let nextSearchTerm: string | null = null

    for (const message of messages) {
      for (const part of message.parts as Array<ChatPart>) {
        const isCartMutation =
          part.type === 'tool-addArticleToCart' || part.type === 'tool-sendCart'

        if (
          isCartMutation &&
          part.state === 'output-available' &&
          part.toolCallId &&
          !processedToolCallIds.current.has(part.toolCallId)
        ) {
          processedToolCallIds.current.add(part.toolCallId)
          shouldRefreshCart = true
        }

        if (
          part.type === 'tool-searchProducts' &&
          part.state === 'output-available' &&
          part.toolCallId &&
          !processedSearchToolCallIds.current.has(part.toolCallId)
        ) {
          processedSearchToolCallIds.current.add(part.toolCallId)

          const output = part.output as SearchProductsResult
          if (output.ok) {
            nextSearchTerm = output.searchTerm
          }
        }
      }
    }

    if (shouldRefreshCart) {
      void queryClient.invalidateQueries({ queryKey: ['cart'] })
    }

    if (nextSearchTerm && typeof window !== 'undefined') {
      dispatchChatbotSearch(nextSearchTerm)
    }
  }, [messages, queryClient])

  const visibleMessages = useMemo(
    () =>
      messages.filter((message) =>
        (message.parts as Array<ChatPart>).some(
          (part) => part.type !== 'step-start',
        ),
      ),
    [messages],
  )

  async function submitPrompt(prompt: string) {
    const text = prompt.trim()

    if (!text || isBusy || isMissingGeminiKeyInDev) {
      return
    }

    if (!isScreenMode) {
      setIsOpen(true)
    }
    setInput('')
    requestAnimationFrame(() => {
      inputRef.current?.focus()
    })
    await sendMessage({ text })
  }

  if (!isScreenMode && pathname === '/chat') {
    return null
  }

  return (
    <div
      className={
        isScreenMode ? 'chatbot-shell chatbot-shell-screen' : 'chatbot-shell'
      }
    >
      {isOpen ? (
        <section
          className={
            isScreenMode
              ? 'chatbot-panel chatbot-panel-screen rise-in'
              : 'chatbot-panel rise-in'
          }
          aria-label="Chatbot"
        >
          <header className="chatbot-header">
            <div>
              <p className="chatbot-kicker">AI Einkaufsassistent</p>
              <h2 className="chatbot-title">Shop Chat</h2>
            </div>
            <div className="chatbot-header-actions">
              <button
                type="button"
                className="chatbot-text-button"
                onClick={() => {
                  setMessages([])
                  processedToolCallIds.current.clear()
                  processedSearchToolCallIds.current.clear()
                }}
                disabled={!hasMessages || isBusy}
              >
                Leeren
              </button>
              {!isScreenMode ? (
                <button
                  type="button"
                  className="chatbot-icon-button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Chat schliessen"
                >
                  <X size={18} />
                </button>
              ) : null}
            </div>
          </header>

          <div className="chatbot-transcript" ref={scrollRef}>
            <div className="chatbot-transcript-inner" ref={transcriptContentRef}>
              {!hasMessages ? (
                <div className="chatbot-empty-state">
                  <div className="chatbot-empty-icon">
                    <Sparkles size={18} />
                  </div>
                  <div>
                    <h3>Frag mich nach Produkten oder deinem Warenkorb.</h3>
                    <p>
                      Ich kann Produkte suchen, Artikel in den Warenkorb legen und
                      den Warenkorb ueber den bestehenden Checkout senden.
                    </p>
                    {isMissingGeminiKeyInDev ? (
                      <div className="chatbot-dev-hint">
                        <strong>
                          Gemini API Key fehlt in deiner lokalen Umgebung.
                        </strong>
                        <p>
                          Lege eine `.env.local` oder `.env` Datei an und setze
                          `GOOGLE_GENERATIVE_AI_API_KEY`, dann starte den
                          Dev-Server neu.
                        </p>
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {visibleMessages.map((message) => (
                <article
                  key={message.id}
                  className={`chatbot-message chatbot-message-${message.role}`}
                >
                  <div className="chatbot-message-label">
                    {message.role === 'user' ? 'Du' : 'Assistent'}
                  </div>
                  <div className="chatbot-bubble-stack">
                    {(message.parts as Array<ChatPart>).map(
                      (part, index, parts) => (
                        <MessagePartView
                          key={`${message.id}-${part.type}-${part.toolCallId ?? index}`}
                          part={part}
                          messageParts={parts}
                          onPrompt={submitPrompt}
                          renderMode={mode}
                        />
                      ),
                    )}
                  </div>
                </article>
              ))}

              {error ? (
                <div className="chatbot-system-note chatbot-system-note-error">
                  {error.message}
                </div>
              ) : null}
            </div>
          </div>

          {!hasMessages ? (
            <div className="chatbot-prompts">
              {starterPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="chatbot-prompt"
                  onClick={() => void submitPrompt(prompt)}
                  disabled={isBusy || isMissingGeminiKeyInDev}
                >
                  {prompt}
                </button>
              ))}
            </div>
          ) : null}

          <form
            className="chatbot-composer"
            onSubmit={(event) => {
              event.preventDefault()
              void submitPrompt(input)
            }}
          >
            <label className="sr-only" htmlFor="chatbot-input">
              Nachricht eingeben
            </label>
            <input
              id="chatbot-input"
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="z.B. Suche Mozzarella oder sende meinen Warenkorb"
              className="chatbot-input"
              disabled={isInputDisabled}
            />
            <button
              type="submit"
              className="chatbot-submit"
              disabled={isBusy || !input.trim() || isMissingGeminiKeyInDev}
            >
              <SendHorizonal size={16} />
            </button>
          </form>
        </section>
      ) : null}

      {!isScreenMode ? (
        <button
          type="button"
          className="chatbot-launcher"
          onClick={() => setIsOpen((value) => !value)}
          aria-expanded={isOpen}
          aria-label="Chatbot oeffnen"
        >
          <span className="chatbot-launcher-icon">
            <MessageCircle size={18} />
          </span>
          <span>
            <strong>Shop Chat</strong>
            <small>Produkte suchen & bestellen</small>
          </span>
        </button>
      ) : null}
    </div>
  )
}

function MessagePartView({
  part,
  messageParts,
  onPrompt,
  renderMode,
}: {
  part: ChatPart
  messageParts: Array<ChatPart>
  onPrompt: (prompt: string) => Promise<void>
  renderMode: ChatbotWidgetMode
}) {
  if (part.type === 'step-start') {
    return null
  }

  const shouldHideFloatingSearchNarration =
    renderMode === 'floating' &&
    part.type === 'text' &&
    messageParts.some(
      (messagePart) =>
        messagePart.type === 'tool-searchProducts' &&
        messagePart.state === 'output-available',
    )

  if (shouldHideFloatingSearchNarration) {
    return null
  }

  if (part.type === 'text' && part.text) {
    return <div className="chatbot-bubble">{part.text}</div>
  }

  if (part.type === 'tool-searchProducts') {
    return (
      <SearchToolView part={part} onPrompt={onPrompt} renderMode={renderMode} />
    )
  }

  if (part.type === 'tool-getCart') {
    return (
      <CartToolView part={part} onPrompt={onPrompt} renderMode={renderMode} />
    )
  }

  if (part.type === 'tool-addArticleToCart') {
    return (
      <AddToCartToolView
        part={part}
        onPrompt={onPrompt}
        renderMode={renderMode}
      />
    )
  }

  if (part.type === 'tool-sendCart') {
    return <SendCartToolView part={part} renderMode={renderMode} />
  }

  if (part.type.startsWith('tool-') && part.state === 'output-error') {
    return (
      <div className="chatbot-system-note chatbot-system-note-error">
        {part.errorText ?? 'Die Tool-Ausfuehrung ist fehlgeschlagen.'}
      </div>
    )
  }

  return null
}

function SearchToolView({
  part,
  onPrompt,
  renderMode,
}: {
  part: ChatPart
  onPrompt: (prompt: string) => Promise<void>
  renderMode: ChatbotWidgetMode
}) {
  if (part.state !== 'output-available') {
    return (
      <div className="chatbot-system-note">Ich suche passende Produkte...</div>
    )
  }

  const output = part.output as SearchProductsResult

  if (!output.ok) {
    return <ErrorResultCard result={output} />
  }

  if (renderMode === 'floating') {
    return (
      <PlainTextToolResult
        lines={[
          `Suche nach "${output.searchTerm}" aktualisiert.`,
          `${output.totalCount} Treffer gefunden.`,
        ]}
      />
    )
  }

  return (
    <section className="chatbot-card-grid">
      <div className="chatbot-result-meta">
        <strong>{output.totalCount} Treffer</strong> fuer &quot;
        {output.searchTerm}&quot;
      </div>
      {output.articles.map((article) => (
        <article key={article.articleNumber} className="chatbot-product-card">
          <div className="chatbot-product-topline">
            <span className="chatbot-article-badge">
              {article.articleNumber}
            </span>
            <span className="chatbot-price">{formatMoney(article.price)}</span>
          </div>
          <div className="chatbot-product-body">
            <div className="chatbot-product-thumb">
              {getArticleImageUrl(article.celumId) ? (
                <img
                  src={getArticleImageUrl(article.celumId) ?? undefined}
                  alt={article.description}
                />
              ) : (
                <div className="article-thumb-fallback">Kein Bild</div>
              )}
            </div>
            <div className="chatbot-product-copy">
              <h3>{article.description}</h3>
              <p>
                {article.brand ? `${article.brand} · ` : ''}
                {article.unitText ?? '-'}
              </p>
              <p>
                {article.sellAmount ?? '-'} {article.sellUnit ?? ''}
              </p>
            </div>
          </div>
          <div className="chatbot-action-row">
            <button
              type="button"
              className="chatbot-secondary-action"
              onClick={() =>
                void onPrompt(
                  `Erzaehle mir mehr ueber Artikel ${article.articleNumber}.`,
                )
              }
            >
              Details
            </button>
            <button
              type="button"
              className="chatbot-primary-action"
              onClick={() =>
                void onPrompt(
                  `Fuege Artikel ${article.articleNumber} mit Menge 1 in den Warenkorb.`,
                )
              }
            >
              In den Warenkorb
            </button>
          </div>
        </article>
      ))}
    </section>
  )
}

function CartToolView({
  part,
  onPrompt,
  renderMode,
}: {
  part: ChatPart
  onPrompt: (prompt: string) => Promise<void>
  renderMode: ChatbotWidgetMode
}) {
  if (part.state !== 'output-available') {
    return (
      <div className="chatbot-system-note">Ich lade deinen Warenkorb...</div>
    )
  }

  const output = part.output as CartSnapshotResult

  if (!output.ok) {
    return <ErrorResultCard result={output} />
  }

  if (renderMode === 'floating') {
    return (
      <PlainTextToolResult
        lines={[
          `Warenkorb von ${output.user.username}: ${output.totalItems} Positionen, Gesamt ${formatMoney(output.totalAmount)}.`,
          ...(output.items.length
            ? output.items.map(
                (item) =>
                  `${item.articleNumber} - ${item.description}, Menge ${item.quantity}, Total ${formatMoney(item.lineTotal)}`,
              )
            : ['Dein Warenkorb ist aktuell leer.']),
        ]}
      />
    )
  }

  return (
    <section className="chatbot-summary-card">
      <div className="chatbot-summary-head">
        <div>
          <p>Warenkorb von {output.user.username}</p>
          <strong>{output.totalItems} Positionen</strong>
        </div>
        <span className="chatbot-price">{formatMoney(output.totalAmount)}</span>
      </div>
      <div className="chatbot-summary-list">
        {output.items.length ? (
          output.items.map((item) => (
            <div key={item.articleNumber} className="chatbot-summary-item">
              <div className="chatbot-summary-item-content">
                <div className="chatbot-summary-thumb">
                  {getArticleImageUrl(item.celumId) ? (
                    <img
                      src={getArticleImageUrl(item.celumId) ?? undefined}
                      alt={item.description}
                      loading="lazy"
                    />
                  ) : (
                    <div className="article-thumb-fallback">Kein Bild</div>
                  )}
                </div>
                <div>
                  <strong>{item.description}</strong>
                  <p>
                    {item.articleNumber} · Menge {item.quantity}
                    {item.sellAmount ? ` · ${item.sellAmount}` : ''}
                    {item.sellUnit ? ` ${item.sellUnit}` : ''}
                  </p>
                </div>
              </div>
              <span>{formatMoney(item.lineTotal)}</span>
            </div>
          ))
        ) : (
          <p className="chatbot-empty-copy">Dein Warenkorb ist aktuell leer.</p>
        )}
      </div>
      {output.items.length ? (
        <button
          type="button"
          className="chatbot-primary-action chatbot-full-width"
          onClick={() => void onPrompt('Sende meinen Warenkorb.')}
        >
          <ShoppingCart size={16} />
          Warenkorb senden
        </button>
      ) : null}
    </section>
  )
}

function AddToCartToolView({
  part,
  onPrompt,
  renderMode,
}: {
  part: ChatPart
  onPrompt: (prompt: string) => Promise<void>
  renderMode: ChatbotWidgetMode
}) {
  if (part.state !== 'output-available') {
    return (
      <div className="chatbot-system-note">
        Ich lege den Artikel in den Warenkorb...
      </div>
    )
  }

  const output = part.output as AddArticleResult

  if (!output.ok) {
    return <ErrorResultCard result={output} />
  }

  if (renderMode === 'floating') {
    return (
      <PlainTextToolResult
        lines={[
          `Artikel ${output.item.articleNumber} hinzugefuegt.`,
          `Menge im Warenkorb: ${output.item.quantity}.`,
          `Warenkorb: ${output.totalItems} Positionen, ${formatMoney(output.totalAmount)}.`,
        ]}
      />
    )
  }

  return (
    <section className="chatbot-summary-card">
      <div className="chatbot-summary-head">
        <div>
          <p>Zum Warenkorb hinzugefuegt</p>
          <strong>{output.item.description}</strong>
        </div>
        <span className="chatbot-price">
          {formatMoney(output.item.lineTotal)}
        </span>
      </div>
      <div className="chatbot-summary-list">
        <div className="chatbot-summary-item">
          <div>
            <strong>Artikel {output.item.articleNumber}</strong>
            <p>Menge im Warenkorb: {output.item.quantity}</p>
          </div>
          <span>{formatMoney(output.totalAmount)}</span>
        </div>
      </div>
      <div className="chatbot-action-row">
        <button
          type="button"
          className="chatbot-secondary-action"
          onClick={() => void onPrompt('Zeig mir meinen Warenkorb.')}
        >
          Warenkorb zeigen
        </button>
        <button
          type="button"
          className="chatbot-primary-action"
          onClick={() => void onPrompt('Sende meinen Warenkorb.')}
        >
          Weiter zum Senden
        </button>
      </div>
    </section>
  )
}

function SendCartToolView({
  part,
  renderMode,
}: {
  part: ChatPart
  renderMode: ChatbotWidgetMode
}) {
  if (part.state !== 'output-available') {
    return (
      <div className="chatbot-system-note">Ich sende deinen Warenkorb...</div>
    )
  }

  const output = part.output as SendCartResult

  if (!output.ok) {
    return <ErrorResultCard result={output} />
  }

  if (renderMode === 'floating') {
    return (
      <PlainTextToolResult
        lines={[
          `Bestellung uebermittelt: ${output.orderNumber}.`,
          `${output.totalItems} Positionen, Gesamt ${formatMoney(output.totalAmount)}.`,
          `Zeitpunkt: ${new Date(output.submittedAt).toLocaleString('de-CH')}.`,
        ]}
      />
    )
  }

  return (
    <section className="chatbot-summary-card chatbot-summary-card-success">
      <div className="chatbot-summary-head">
        <div>
          <p>Bestellung uebermittelt</p>
          <strong>{output.orderNumber}</strong>
        </div>
        <span className="chatbot-price">{formatMoney(output.totalAmount)}</span>
      </div>
      <div className="chatbot-summary-list">
        <div className="chatbot-summary-item">
          <div>
            <strong>{output.totalItems} Positionen</strong>
            <p>{new Date(output.submittedAt).toLocaleString('de-CH')}</p>
          </div>
          <span>Checkout OK</span>
        </div>
      </div>
    </section>
  )
}

function ErrorResultCard({ result }: { result: ToolErrorResult }) {
  return (
    <div className="chatbot-system-note chatbot-system-note-error">
      {result.error}
    </div>
  )
}

function PlainTextToolResult({ lines }: { lines: string[] }) {
  return (
    <div className="chatbot-bubble whitespace-pre-line">
      {lines.filter(Boolean).join('\n')}
    </div>
  )
}
