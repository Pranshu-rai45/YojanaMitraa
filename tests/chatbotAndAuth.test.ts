import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { generateGroundedChatReply } from '../server/src/chatbot/geminiService';
import { computeProfileCompletion } from '../server/src/users/router';
import { DEMO_OPPORTUNITIES } from '../shared/fixtures/opportunities';

describe('Retrieval-Grounded Chatbot & Security Rules', () => {
  it('returns grounded citations from verified catalog in deterministic fallback mode without GEMINI_API_KEY', async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    const res = await generateGroundedChatReply({
      message: 'Main B.Tech final year mein hoon, kaun si PSU jobs ya scholarship bhar sakta hoon?',
      opportunities: DEMO_OPPORTUNITIES,
      userProfile: {
        personal: { fullName: 'Test Student', state: 'Uttar Pradesh' },
        education: { currentCourse: 'B.Tech', branch: 'Computer Science', isFinalYear: true, isStudent: true },
        economicSocial: { annualFamilyIncome: 180000 },
      },
    });

    expect(res.language).toBe('hinglish');
    expect(res.aiMode).toBe('deterministic_fallback');
    expect(res.citations.length).toBeGreaterThan(0);
    expect(res.citations.every((c) => c.officialUrl.startsWith('https://'))).toBe(true);

    if (prevKey) process.env.GEMINI_API_KEY = prevKey;
  });

  it('computes profile completion percentage accurately', () => {
    const pct = computeProfileCompletion({
      personal: { fullName: 'Priya', state: 'Uttar Pradesh', age: 21, residence: 'urban' },
      education: { currentCourse: 'B.Tech' },
      economicSocial: { annualFamilyIncome: 200000, socialCategory: 'OBC' },
      interests: ['scholarships'],
      preferences: {
        preferredStates: ['Uttar Pradesh'],
        preferredJobLocations: [],
        preferredLanguage: 'en',
        emailNotifications: true,
        pushNotifications: false,
        deadlineReminders: true,
        reminderDaysBefore: [7],
      },
    });
    expect(pct).toBe(100);
  });

  it('enforces strict RBAC and public verification rules in firestore.rules', () => {
    const rulesText = fs.readFileSync(path.resolve(__dirname, '../firestore.rules'), 'utf8');
    expect(rulesText).toContain("request.resource.data.role == 'user'");
    expect(rulesText).toContain("resource.data.publicationStatus == 'published'");
    expect(rulesText).toContain("resource.data.verificationStatus == 'verified'");
    expect(rulesText).toContain('request.auth.token.role == \'super_admin\'');
  });
});
