import { Router } from 'express';
import passport from 'passport';
import { generateTokens } from '../middleware/auth.js';

const router = Router();

function getClientUrl() {
  return process.env.CLIENT_URL || 'http://localhost:3000';
}

function setRefreshCookie(res, token) {
  res.cookie('refreshToken', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

// ─── OAuth callback handler (shared) ─────────────────────────────────────────
function handleOAuthCallback(req, res, err, user) {
  const clientUrl = getClientUrl();
  if (err) {
    if (err.message === 'account_exists') {
      return res.redirect(
        `${clientUrl}/login?error=account_exists&provider=${encodeURIComponent(err.existingProvider || 'email')}`
      );
    }
    console.error('[OAuth Error]', err);
    return res.redirect(`${clientUrl}/login?error=oauth_failed`);
  }
  if (!user) {
    return res.redirect(`${clientUrl}/login?error=cancelled`);
  }

  try {
    const { accessToken, refreshToken } = generateTokens(user);
    setRefreshCookie(res, refreshToken);
    res.redirect(`${clientUrl}/auth/callback?token=${encodeURIComponent(accessToken)}`);
  } catch (tokenErr) {
    console.error('[OAuth Token Error]', tokenErr);
    res.redirect(`${clientUrl}/login?error=token_failed`);
  }
}

// ─── GitHub ───────────────────────────────────────────────────────────────────
/**
 * @swagger
 * /auth/github:
 *   get:
 *     summary: Initiate GitHub OAuth login
 *     tags: [Auth]
 */
router.get(
  '/github',
  passport.authenticate('github', { scope: ['user:email'], session: false })
);

router.get('/github/callback', (req, res, next) => {
  passport.authenticate('github', { session: false }, (err, user) => {
    handleOAuthCallback(req, res, err, user);
  })(req, res, next);
});

// ─── Google ───────────────────────────────────────────────────────────────────
/**
 * @swagger
 * /auth/google:
 *   get:
 *     summary: Initiate Google OAuth login
 *     tags: [Auth]
 */
router.get(
  '/google',
  passport.authenticate('google', { scope: ['profile', 'email'], session: false })
);

router.get('/google/callback', (req, res, next) => {
  passport.authenticate('google', { session: false }, (err, user) => {
    handleOAuthCallback(req, res, err, user);
  })(req, res, next);
});

export default router;
