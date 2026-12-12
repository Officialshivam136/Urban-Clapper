import 'server-only'
import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import { z } from 'zod'
import { COLOURS } from '../constants'
import { AUDIENCES, FABRICS, ITEM_TYPES, OCCASIONS } from '../taxonomy'

const draftSchema = z.object({
  title: z.string().trim().min(1).max(80),
  item_type: z.enum(ITEM_TYPES),
  audience: z.enum(AUDIENCES),
  colour: z.enum(COLOURS),
  fabric: z.enum(FABRICS).nullable(),
  occasion: z.enum(OCCASIONS).nullable(),
})
export type Draft = z.infer<typeof draftSchema>
export type DraftClient = Pick<Anthropic, 'beta'>

const PROMPT = 'This is one piece sold in a clothing shop (a garment, footwear or an accessory). Return a short title (max 8 words), its item type, who it is for, its main colour, and the fabric and occasion, or null for those you cannot tell.'

/** Reads one photo. Returns null whenever the admin should fill the form by hand. */
export async function draftListing(
  image: { base64: string; mediaType: 'image/jpeg' },
  client?: DraftClient,
): Promise<Draft | null> {
  if (!client && !process.env.ANTHROPIC_API_KEY) return null
  const model = process.env.LISTING_MODEL || 'claude-opus-5-5'
  // Server-side refusal fallback exists only for some models.
  const fallback = /^claude-(opus-5|sonnet-5-5|fable-5)/.test(model)
  try {
    const response = await (client ?? new Anthropic()).beta.messages.create({
      model,
      max_tokens: 16000,
      ...(fallback && { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const }),
      output_config: { effort: 'low', format: zodOutputFormat(draftSchema) },
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: image.mediaType, data: image.base64 } },
          { type: 'text', text: PROMPT },
        ],
      }],
      // The admin is waiting on this; past half a minute, filling the form by hand is quicker.
    }, { timeout: 30_000, maxRetries: 0 })
    if (response.stop_reason !== 'end_turn') return null
    const text = response.content.find(block => block.type === 'text')?.text ?? ''
    return draftSchema.parse(JSON.parse(text))
  } catch (error) {
    console.error('Could not draft a listing:', error instanceof Error ? error.message : error)
    return null
  }
}
