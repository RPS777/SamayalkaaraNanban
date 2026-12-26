// Every word the user sees. Tamil and Hindi files will have the same shape.
export const en = {
  appName: 'nanban',
  mainMenu: 'Main menu',
  darkTheme: 'Dark theme',
  comingSoon: 'Coming soon.',
  nav: { home: 'Home', kitchen: 'Kitchen', cook: 'Cook', budget: 'Budget', profile: 'Profile' },
  addGroceries: 'Add groceries',
  // Each heading has a light part and a bold part
  headings: {
    home: ['Vanakkam!', 'What shall we cook?'],
    kitchen: ['Your kitchen,', 'what to use first.'],
    cook: ['Dishes', 'for tonight.'],
    budget: ['Groceries', 'this month.'],
    profile: ['What Nanban', 'knows about you.'],
    add: ['Say it, check it,', 'save it.'],
    notFound: ['Nothing cooking', 'on this page.'],
  },
  goHome: 'Go to Home',
  server: {
    checking: 'Checking the kitchen...',
    open: "Nanban's kitchen is open.",
    closed: "Can't reach the kitchen right now. Check your connection and try again.",
    retry: 'Try again',
  },
} as const
