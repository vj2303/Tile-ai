import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions'
import { systemPrompts, Language } from '@/lib/config'

export async function POST(req: NextRequest) {
  try {
    const { messages, language, images } = await req.json()

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: 'Invalid messages' }, { status: 400 })
    }

    const lang: Language = language || 'hi'

    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    })

    // Convert messages for vision: last user message may have images
    const formattedMessages: ChatCompletionMessageParam[] = messages.map(
      (m: { role: string; content: string; images?: string[] }, i: number) => {
        const isLastUser = i === messages.length - 1 && m.role === 'user'
        const hasImages = isLastUser && images?.length
        if (hasImages) {
          const content: Array<{ type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }> = [
            { type: 'text', text: m.content },
          ]
          for (const img of images) {
            content.push({ type: 'image_url', image_url: { url: img } })
          }
          return { role: 'user' as const, content }
        }
        return { role: m.role as 'user' | 'assistant', content: m.content }
      }
    )

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      max_tokens: 500,
      temperature: 0.7,
      messages: [
        { role: 'system', content: systemPrompts[lang] },
        ...formattedMessages,
      ],
    })

    const reply = response.choices[0]?.message?.content || 'Sorry, no response.'

    return NextResponse.json({ reply })
  } catch (error: any) {
    console.error('OpenAI error:', error)
    return NextResponse.json(
      { error: error?.message || 'Something went wrong' },
      { status: 500 }
    )
  }
}
