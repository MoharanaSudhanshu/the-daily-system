export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function getGreeting(date = new Date()): {
  greeting: string;
  period: 'morning' | 'afternoon' | 'evening' | 'night';
  quote: string;
} {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) {
    return {
      greeting: 'Good Morning',
      period: 'morning',
      quote: 'Small actions. Extraordinary results.',
    };
  }
  if (hour >= 12 && hour < 17) {
    return {
      greeting: 'Good Afternoon',
      period: 'afternoon',
      quote: 'Focus on the system, and the outcomes follow.',
    };
  }
  if (hour >= 17 && hour < 21) {
    return {
      greeting: 'Good Evening',
      period: 'evening',
      quote: 'Consistency beats intensity every single time.',
    };
  }
  return {
    greeting: 'Good Night',
    period: 'night',
    quote: 'Rest well. Tomorrow is built tonight.',
  };
}