
import { prisma } from './lib/prisma';

async function testQuery() {
  const email = 'admin@eperjadin.go.id';

  try {
    console.log(`Searching for user with email: ${email}`);
    const user = await prisma.user.findUnique({
      where: { email },
      include: { accounts: true },
    });

    if (!user) {
      console.error('User not found!');
      return;
    }

    console.log('User found:', user);

    console.log(`Searching for account with providerId: 'email'`);
    const emailAccount = user.accounts.find(acc => acc.providerId === 'email');

    if (!emailAccount) {
      console.error('Email account not found for this user!');
      return;
    }

    console.log('Email account found:', emailAccount);

    // Alternative query, maybe what better-auth is doing
    console.log(`Directly querying Account table with accountId: ${email}`);
    const directAccount = await prisma.account.findFirst({
        where: {
            providerId: 'email',
            accountId: email
        }
    });

    if (!directAccount) {
        console.error('Direct account query failed!');
        return;
    }

    console.log('Direct account found:', directAccount);
  } catch(e) {
    console.error("An error occurred during the query test:", e);
  } finally {
    await prisma.$disconnect();
  }
}

testQuery();
