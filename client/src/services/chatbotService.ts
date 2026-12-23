import { rankOpportunities } from '@shared/eligibility/engine';
import { DEMO_OPPORTUNITIES } from '@shared/fixtures/opportunities';
import type { ChatCitation, Opportunity, UserProfile } from '@shared/types';
import { formatDateIST } from '@shared/utils/dates';
import { apiRequest } from './apiClient';

export interface ChatbotApiResponse {
  reply: string;
  language: string;
  citations: ChatCitation[];
  suggestedFollowUps: string[];
  disclaimer: string;
  aiMode: 'gemini_rag' | 'deterministic_fallback';
}

export async function sendChatbotMessage(params: {
  message: string;
  language?: string;
  consentToSave?: boolean;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  userProfile?: Partial<UserProfile> | null;
  catalogPool?: Opportunity[];
}): Promise<ChatbotApiResponse> {
  try {
    return await apiRequest<ChatbotApiResponse>('/chatbot/message', {
      method: 'POST',
      body: JSON.stringify({
        message: params.message,
        language: params.language ?? 'auto',
        consentToSave: params.consentToSave ?? false,
        history: params.history?.slice(-6),
        inlineProfile: params.userProfile
          ? {
              age: params.userProfile.personal?.age,
              state: params.userProfile.personal?.state,
              gender: params.userProfile.personal?.gender,
              annualFamilyIncome: params.userProfile.economicSocial?.annualFamilyIncome,
              socialCategory: params.userProfile.economicSocial?.socialCategory,
              currentCourse: params.userProfile.education?.currentCourse,
              branch: params.userProfile.education?.branch,
              isFinalYear: params.userProfile.education?.isFinalYear,
            }
          : undefined,
      }),
    });
  } catch {
    // Graceful local deterministic RAG fallback if API server is not started
    const pool =
      params.catalogPool && params.catalogPool.length > 0
        ? params.catalogPool
        : import.meta.env.VITE_ENABLE_DEMO_DATA === 'true'
          ? DEMO_OPPORTUNITIES
          : [];
    const q = params.message.toLowerCase();
    const ranked = rankOpportunities(pool, params.userProfile ?? {})
      .map((item) => {
        const hay = `${item.opportunity.title} ${item.opportunity.description} ${item.opportunity.category} ${item.opportunity.tags.join(' ')} ${item.opportunity.applicableStates.join(' ')}`.toLowerCase();
        const kwHits = q
          .split(/\s+/)
          .filter((w) => w.length >= 2 && hay.includes(w)).length;
        return { ...item, combined: kwHits * 15 + item.evaluation.score };
      })
      .sort((a, b) => b.combined - a.combined)
      .slice(0, 4);

    const lines = ranked.map(
      (r, idx) =>
        `${idx + 1}. ${r.opportunity.title} (${r.opportunity.organization}) — ${r.evaluation.status} • Deadline: ${formatDateIST(r.opportunity.applicationDeadline)}`,
    );

    return {
      reply:
        lines.length > 0
          ? `Backend API server is currently offline, so here are deterministic matches from the local verified fixture catalog:\n\n${lines.join('\n')}`
          : 'No matching verified opportunities found. Please start the backend API server for full Gemini RAG responses.',
      language: /[\u0900-\u097F]/.test(params.message) ? 'hi' : 'en',
      citations: ranked.map((r) => ({
        id: r.opportunity.id,
        title: r.opportunity.title,
        opportunityType: r.opportunity.opportunityType,
        slug: r.opportunity.slug,
        officialUrl: r.opportunity.officialUrl,
        sourceUrl: r.opportunity.sourceUrl,
        deadline: r.opportunity.applicationDeadline,
      })),
      suggestedFollowUps: [
        'Which opportunities are closing soon?',
        'Show scholarships for engineering students',
      ],
      disclaimer:
        'Yojana Mitra is an independent discovery platform. Verify final eligibility and dates on official portals.',
      aiMode: 'deterministic_fallback',
    };
  }
}
