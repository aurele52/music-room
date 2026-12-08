import type { RequestHandler } from 'express';
import { resolveAuthenticatedUser } from '../services/authenticatedUser.js';

export const requireAuth: RequestHandler = async (req, res, next) => {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Authentification requise'
    });
    return;
  }

  try {
    const token = authorization.slice(7);
    const userId = await resolveAuthenticatedUser(token);

    if (!userId) {
      res.status(401).json({
        error: 'Session invalide ou révoquée'
      });
      return;
    }

    res.locals.userId = userId;
    next();
  } catch (error) {
    if (error instanceof Error &&
        error.message === 'JWT_SECRET manquant') {
      next(error);
      return;
    }

    res.status(401).json({
      error: 'Token invalide ou expiré'
    });
  }
};
