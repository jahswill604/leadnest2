// Niche names match NICHES in lib/site.ts. Anything else is "Other".
const RULES: [string, RegExp][] = [
  ["Real estate", /apartment|rent|flat|house|land|bedroom|self.?contain|estate|shop space|agent/i],
  ["Cars", /\bcars?\b|driver|mechanic|toyota|lexus|vehicle|tyre|rideshare/i],
  ["Phones and electronics", /phone|iphone|samsung|laptop|tablet|generator|keyboard|charger|fan\b|repair|electronic|inverter/i],
  ["Fashion", /fashion|tailor|cloth|wear|shoe|sneaker|\bcaps?\b|bag|wig|parfum|perfume|dress|outfit|beauty|wax|hair/i],
  ["Home services", /plumb|clean|electrician|carpenter|painter|fumigat|\bac\b|air condition|install/i],
  ["Events", /event|venue|photograph|videograph|decor|\bmc\b|\bdj\b|wedding|party|hall/i],
  ["Food and catering", /food|cater|cake|chops|lunch|bread|cook|meal|restaurant|baker/i],
  ["Business services", /print|logistic|design|account|bus\b|delivery|dispatch|website|branding|consult|legal/i],
];

export function niche(category: string, title: string): string {
  const text = `${category} ${title}`;
  for (const [name, re] of RULES) if (re.test(text)) return name;
  return "Other";
}
