export interface RobotsRule {
  allow: boolean;
  path: string;
  line: number;
}

export interface RobotsGroup {
  agents: string[];
  rules: RobotsRule[];
}

export interface Robots {
  groups: RobotsGroup[];
  sitemaps: string[];
  unknownLines: number[];
}

// Parses robots.txt as RFC 9309 describes it.
export function parseRobots(text: string, base: string): Robots {
  const groups: RobotsGroup[] = [];
  const sitemaps: string[] = [];
  const unknownLines: number[] = [];
  let current: RobotsGroup | null = null;
  let collectingAgents = false;

  text.split(/\r\n|\r|\n/).forEach((rawLine, index) => {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (line === '') {
      return;
    }
    const separator = line.indexOf(':');
    if (separator === -1) {
      unknownLines.push(index + 1);
      return;
    }
    const key = line.slice(0, separator).trim().toLowerCase();
    const value = line.slice(separator + 1).trim();
    if (key === 'user-agent') {
      if (!collectingAgents || !current) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      // Only the product token counts: "Googlebot/2.1" is the group of googlebot.
      current.agents.push(value.toLowerCase().match(/^[a-z_-]+|^\*/)?.[0] ?? value.toLowerCase());
      collectingAgents = true;
    } else if (key === 'allow' || key === 'disallow') {
      collectingAgents = false;
      if (current && value !== '') {
        current.rules.push({ allow: key === 'allow', path: value, line: index + 1 });
      } else if (!current) {
        unknownLines.push(index + 1);
      }
    } else if (key === 'sitemap') {
      if (URL.canParse(value, base)) {
        sitemaps.push(new URL(value, base).href);
      } else {
        unknownLines.push(index + 1);
      }
    } else if (key !== 'crawl-delay' && key !== 'host' && key !== 'clean-param') {
      unknownLines.push(index + 1);
    }
  });
  return { groups, sitemaps, unknownLines };
}

function matches(pattern: string, path: string): boolean {
  const anchored = pattern.endsWith('$');
  // The page path is percent-encoded: a rule written with "é" must be compared encoded too.
  const encoded = pattern.replace(/[^\p{ASCII}]+/gu, (text) => encodeURIComponent(text));
  const [start = '', ...parts] = (anchored ? encoded.slice(0, -1) : encoded).split('*');
  if (anchored && parts.length === 0) {
    return path === start;
  }
  if (!path.startsWith(start)) {
    return false;
  }
  // No regular expression: a rule with many wildcards would make it backtrack for minutes.
  const last = anchored ? (parts.pop() ?? '') : '';
  let position = start.length;
  for (const part of parts) {
    const found = path.indexOf(part, position);
    if (found === -1) {
      return false;
    }
    position = found + part.length;
  }
  return path.length - last.length >= position && path.endsWith(last);
}

export interface RobotsVerdict {
  allowed: boolean;
  rule: RobotsRule | null;
}

// The most specific group wins, then the longest matching rule; Allow wins a tie.
export function isAllowed(robots: Robots, agent: string, url: string): RobotsVerdict {
  const name = agent.toLowerCase();
  const own = robots.groups.filter((group) => group.agents.includes(name));
  const chosen = own.length > 0 ? own : robots.groups.filter((group) => group.agents.includes('*'));
  const { pathname, search } = new URL(url);
  const path = pathname + search;
  let best: RobotsRule | null = null;
  for (const rule of chosen.flatMap((group) => group.rules)) {
    if (
      matches(rule.path, path) &&
      (!best ||
        rule.path.length > best.path.length ||
        (rule.path.length === best.path.length && rule.allow))
    ) {
      best = rule;
    }
  }
  return { allowed: best?.allow ?? true, rule: best };
}
