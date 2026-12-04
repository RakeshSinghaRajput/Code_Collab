import passport from 'passport';
import { Strategy as GitHubStrategy } from 'passport-github2';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { User } from '../models/User.js';

// ─── Helper: generate a unique username from a display name ───────────────────
async function generateUsername(base) {
  let slug = base
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 30);

  if (!slug) slug = 'user';

  let username = slug;
  let counter = 1;
  while (await User.exists({ username })) {
    username = `${slug}${counter}`;
    counter++;
  }
  return username;
}

// ─── Helper: find or create an OAuth user ────────────────────────────────────
async function findOrCreateOAuthUser({ provider, providerId, email, name, avatarUrl }) {
  // 1. Existing user with same provider + providerId
  const existingByProvider = await User.findOne({ provider, providerId });
  if (existingByProvider) return existingByProvider;

  // 2. Email already belongs to another account — do NOT auto-link
  if (email) {
    const existingByEmail = await User.findOne({ email: email.toLowerCase() });
    if (existingByEmail) {
      const err = new Error('account_exists');
      err.existingProvider = existingByEmail.provider;
      throw err;
    }
  }

  // 3. Create a new user
  const username = await generateUsername(name || email?.split('@')[0] || 'user');
  return User.create({
    name: name || username,
    username,
    email: email ? email.toLowerCase() : `${provider}_${providerId}@noemail.codecollab`,
    passwordHash: null,
    avatarUrl: avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(username)}`,
    role: 'EDITOR',
    provider,
    providerId: String(providerId),
  });
}

// ─── Call this AFTER dotenv.config() has run ─────────────────────────────────
export function initPassport() {
  // GitHub strategy — only register if credentials are present
  if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
    passport.use(
      new GitHubStrategy(
        {
          clientID: process.env.GITHUB_CLIENT_ID,
          clientSecret: process.env.GITHUB_CLIENT_SECRET,
          callbackURL: process.env.GITHUB_CALLBACK_URL || 'http://localhost:5000/api/auth/github/callback',
          scope: ['user:email'],
        },
        async (_accessToken, _refreshToken, profile, done) => {
          try {
            const emails = profile.emails || [];
            const primaryEmail =
              emails.find((e) => e.primary)?.value || emails[0]?.value || null;
            const user = await findOrCreateOAuthUser({
              provider: 'github',
              providerId: profile.id,
              email: primaryEmail,
              name: profile.displayName || profile.username,
              avatarUrl: profile.photos?.[0]?.value || '',
            });
            done(null, user);
          } catch (err) {
            done(err, null);
          }
        }
      )
    );
    console.log('✅ GitHub OAuth strategy registered');
  } else {
    console.warn('⚠️  GITHUB_CLIENT_ID/SECRET not set — GitHub OAuth disabled');
  }

  // Google strategy — only register if credentials are present
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    passport.use(
      new GoogleStrategy(
        {
          clientID: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          callbackURL: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:5000/api/auth/google/callback',
        },
        async (_accessToken, _refreshToken, profile, done) => {
          try {
            const email = profile.emails?.[0]?.value || null;
            const user = await findOrCreateOAuthUser({
              provider: 'google',
              providerId: profile.id,
              email,
              name: profile.displayName,
              avatarUrl: profile.photos?.[0]?.value || '',
            });
            done(null, user);
          } catch (err) {
            done(err, null);
          }
        }
      )
    );
    console.log('✅ Google OAuth strategy registered');
  } else {
    console.warn('⚠️  GOOGLE_CLIENT_ID/SECRET not set — Google OAuth disabled');
  }

  return passport;
}

export default passport;
