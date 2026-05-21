export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');

  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    const response = await fetch('https://www.planity.com/le-studio-by-morgane-77220-tournan-en-brie', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept-Language': 'fr-FR,fr;q=0.9',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      }
    });

    const html = await response.text();

    // Extract reviews from Planity HTML
    const avis = [];
    
    // Match note + text + date pattern from Planity
    const reviewRegex = /(\d+),(\d+)\s*\n([\s\S]*?)\n(\d{2}\/\d{2}\/\d{4})/g;
    let match;
    while ((match = reviewRegex.exec(html)) !== null && avis.length < 6) {
      const note = parseFloat(match[1] + '.' + match[2]);
      const texte = match[3].trim().replace(/\s+/g, ' ');
      const date = match[4];
      if (texte.length > 10) {
        avis.push({ note, texte, date });
      }
    }

    // Fallback: simpler extraction - look for review text blocks
    if (avis.length === 0) {
      // Split by date pattern dd/mm/yyyy
      const parts = html.split(/(\d{2}\/\d{2}\/\d{4})/);
      for (let i = 0; i < parts.length - 1 && avis.length < 6; i += 2) {
        const date = parts[i + 1];
        // Look backwards for note and text
        const block = parts[i];
        const noteMatch = block.match(/(\d+)[,.](\d+)\s*$/);
        const note = noteMatch ? parseFloat(noteMatch[1] + '.' + noteMatch[2]) : 5;
        
        // Extract text - last meaningful paragraph before the date
        const lines = block.split('\n').map(l => l.trim()).filter(l => l.length > 15 && !/^[\d,]+$/.test(l));
        const texte = lines[lines.length - 1] || '';
        
        if (texte.length > 10) {
          // Format date fr
          const [d, m, y] = date.split('/');
          const mois = ['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
          const dateStr = `${parseInt(d)} ${mois[parseInt(m)-1]} ${y}`;
          avis.push({ note, texte, date: dateStr });
        }
      }
    }

    if (avis.length === 0) {
      return res.status(200).json({ avis: [], fallback: true });
    }

    res.status(200).json({ avis: avis.slice(0, 6) });

  } catch (err) {
    res.status(500).json({ error: err.message, avis: [] });
  }
}
