import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { db } from "./db";
import { sendVerificationEmail } from "./email";

// Same switch as lib/db.ts: Postgres in production, MySQL on your machine.
const isPostgres = process.env.DATABASE_URL?.startsWith("postgres");

export const auth = betterAuth({
  database: prismaAdapter(db, {
    provider: isPostgres ? "postgresql" : "mysql",
  }),
  emailAndPassword: {
    enabled: true,
    // People can sign in before verifying. Only tenancy linking needs a verified email.
    requireEmailVerification: false,
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendVerificationEmail(user.email, user.name, url);
    },
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },
});

export type Session = typeof auth.$Infer.Session;