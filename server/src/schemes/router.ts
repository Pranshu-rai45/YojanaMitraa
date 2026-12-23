import { Router } from 'express';
import { DEFAULT_CATEGORIES } from '../../../shared/fixtures/opportunities';
import type { OpportunityType } from '../../../shared/types';
import { isClosingSoonIST } from '../../../shared/utils/dates';
import {
  FirestoreUnavailableError,
  fetchVerifiedOpportunities,
  findOpportunityBySlugOrId,
} from '../utils/opportunityRepository';

export function buildCatalogRouter(fixedType?: OpportunityType) {
  const router = Router();

  router.get('/', async (req, res) => {
    try {
      const search = String(req.query.q ?? '').trim().toLowerCase();
      const level = String(req.query.level ?? '').trim().toLowerCase();
      const state = String(req.query.state ?? '').trim().toLowerCase();
      const category = String(req.query.category ?? '').trim().toLowerCase();
      const closingSoon = req.query.closingSoon === 'true';
      const page = Math.max(1, Number(req.query.page ?? 1));
      const pageSize = Math.min(50, Math.max(1, Number(req.query.limit ?? 20)));

      const { items, dataSource } = await fetchVerifiedOpportunities({
        type: fixedType,
        limit: 200,
      });

      const filtered = items.filter((item) => {
        if (level && item.governmentLevel !== level) return false;
        if (
          state &&
          !item.applicableStates.some(
            (s) => s.toLowerCase() === state || s.toLowerCase() === 'all india',
          )
        ) {
          return false;
        }
        if (category && !item.category.toLowerCase().includes(category)) return false;
        if (closingSoon && !isClosingSoonIST(item.applicationDeadline, 14)) return false;
        if (search) {
          const hay = [
            item.title,
            item.titleHi ?? '',
            item.description,
            item.organization,
            item.category,
            item.tags.join(' '),
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      });

      const start = (page - 1) * pageSize;
      const paginated = filtered.slice(start, start + pageSize);

      res.json({
        items: paginated,
        total: filtered.length,
        page,
        pageSize,
        totalPages: Math.ceil(filtered.length / pageSize),
        dataSource,
      });
    } catch (err) {
      if (err instanceof FirestoreUnavailableError) {
        res.status(503).json({
          error: err.message,
          hint: err.hint,
        });
        return;
      }
      res.status(500).json({
        error: 'Failed to fetch opportunities.',
        details: err instanceof Error ? err.message : undefined,
      });
    }
  });

  router.get('/:slugOrId', async (req, res) => {
    try {
      const item = await findOpportunityBySlugOrId(String(req.params.slugOrId));
      if (!item || (fixedType && item.opportunityType !== fixedType)) {
        res.status(404).json({ error: 'Opportunity not found.' });
        return;
      }
      res.json({ item });
    } catch (err) {
      res.status(500).json({
        error: 'Failed to fetch opportunity details.',
        details: err instanceof Error ? err.message : undefined,
      });
    }
  });

  return router;
}

export const schemesRouter = buildCatalogRouter('scheme');
export const scholarshipsRouter = buildCatalogRouter('scholarship');
export const jobsRouter = buildCatalogRouter('job');
export const internshipsRouter = buildCatalogRouter('internship');
export const allOpportunitiesRouter = buildCatalogRouter();

export const categoriesRouter = Router();
categoriesRouter.get('/', (_req, res) => {
  res.json({ items: DEFAULT_CATEGORIES });
});
