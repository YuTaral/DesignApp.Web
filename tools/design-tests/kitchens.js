// The 5 Houzz kitchens built by hand in the room builder (what a user places), saved with the builder's own save.
// Positions in cm: x across from the left wall, y down from the back wall (the photo looks at the back wall).
const base = (o) => ({ x: 0, y: 0, rotation: 0, wall: null, elevation: 0, form: 'Standard', parts: null, decorations: null, material: '', covering: null, worktop: null, lit: null, sheen: null, ...o })
const top = (material, color, backsplash, backsplashColor) => ({ material, color, backsplash, backsplashColor })
const run = (label, x, width, color, material, worktop, decorations = null) => base({ label, shape: 'Box', x, y: 30, width, depth: 60, height: 90, color, material, worktop, decorations })
const tall = (label, x, width, color, material, height = 230) => base({ label, shape: 'Box', x, y: 30, width, depth: 60, height, color, material })
const onBack = (label, shape, x, width, height, elevation, color, material = '') => base({ label, shape, x, y: 0, width, depth: shape === 'Window' ? 10 : 35, height, wall: 0, elevation, color, material })
const win = (x, width = 120, height = 130, elevation = 105) => ({ ...onBack('window', 'Window', x, width, height, elevation, '#F4F1EA', 'painted wood'), depth: 10 })
const door = () => base({ label: 'door', shape: 'Door', x: 70, y: 0, width: 90, depth: 5, height: 210, wall: 3, color: '#F4F1EA', material: 'painted wood' })
const hood = (label, x, width, color, material) => ({ ...onBack(label, 'WallBox', x, width, 90, 150, color, material), depth: 55 })
const uppers = (label, x, width, color, material, height = 90) => onBack(label, 'WallBox', x, width, height, 150, color, material)
const zone = (x, width, elevation, height, material, color) => base({ label: 'tiled wall', shape: 'WallZone', x, y: 0, width, depth: 1, height, wall: 0, elevation, color, material })
const island = (x, y, width, depth, color, material, worktop, decorations, label = 'large kitchen island') => base({ label, shape: 'Box', x, y, width, depth, height: 92, color, material, worktop, decorations })
const stools = (xs, y, width, height, color, material, label = 'bar stool with back') => xs.map((x) => base({ label, shape: 'Chair', x, y, width, depth: width, height, rotation: 180, color, material }))
const lights = (label, shape, xs, y, width, drop, color, material) => xs.map((x) => base({ label, shape, x, y, width, depth: width, height: drop, color, material }))
const fittings = (o) => ({ fronts: 'Shaker', glassUppers: false, handles: 'Bar', hardware: 'BrushedBrass', sink: 'Undermount', tap: 'Gooseneck', basin: 'Integrated', tiles: 'Grid', ...o })

const kitchens = [
  {
    name: 'Texture and Tone', width: 6, length: 5, height: 2.8, wall: '#F5F3EF', floor: '#8F6A45',
    fittings: fittings({ glassUppers: true, tiles: 'Subway' }),
    items: (W, L) => {
      const white = '#F1EEE8'
      const back = top('quartz', '#F2F0EB', 'Tiles', '#ECE8E0')

      return [
        door(L), win(500),
        tall('double tall cabinet', 60, 120, white, 'painted wood', 240),
        run('base cabinets', 185, 130, white, 'painted wood', back, ['potted herbs', 'utensil holder']),
        base({ label: 'range cooker', shape: 'Box', x: 295, y: 30, width: 90, depth: 60, height: 90, color: '#C8C8C8', material: 'stainless steel', decorations: ['pots'] }),
        run('base cabinets', 470, 260, white, 'painted wood', back, ['cutting boards', 'fruit bowl']),
        hood('plaster range hood', 295, 110, white, 'painted plaster'),
        uppers('glass-front upper cabinets', 185, 120, white, 'painted wood'),
        uppers('glass-front upper cabinets', 395, 90, white, 'painted wood'),
        island(300, 270, 300, 110, '#ECE7DF', 'painted wood', top('Calacatta marble', '#F2F0EB', 'None', '#F2F0EB'), ['vase with flowers', 'decorative tray', 'fruit bowl'], 'kitchen island with legs'),
        ...stools([195, 265, 335, 405], 355, 48, 100, '#D9D3C9', 'upholstered fabric', 'upholstered counter stool with oak legs'),
        zone(295, 300, 92, 186, 'Tiles', '#E9E5DC'),
        ...lights('dome pendant light', 'PendantLight', [200, 300, 400], 270, 45, 75, '#B08A5A', 'rattan'),
      ]
    },
  },
  {
    name: 'Modern Farmhouse', width: 6, length: 5, height: 2.8, wall: '#F2F1EE', floor: '#A8855C',
    fittings: fittings({ hardware: 'BrushedSteel', sink: 'Farmhouse', tiles: 'Subway' }),
    items: (W, L) => {
      const oak = '#C49A6C'
      const back = top('Carrara marble', '#EEEEEC', 'Tiles', '#F2F1EE')

      return [
        door(L), win(490, 140, 130, 105),
        tall('double tall cabinet', 60, 120, '#EEEDEA', 'painted wood', 240),
        run('base cabinets', 210, 180, oak, 'oak veneer', back, ['utensil holder']),
        base({ label: 'range cooker', shape: 'Box', x: 345, y: 30, width: 90, depth: 60, height: 90, color: '#C8C8C8', material: 'stainless steel', decorations: ['kettle'] }),
        run('short base cabinets', 420, 60, oak, 'oak veneer', back),
        base({ label: 'base cabinet with a ceramic butler sink', shape: 'Box', x: 490, y: 30, width: 80, depth: 60, height: 90, color: oak, material: 'oak veneer', worktop: back, decorations: ['plant on the windowsill'] }),
        run('short base cabinets', 565, 70, oak, 'oak veneer', back),
        hood('tongue-and-groove range hood', 345, 110, '#EEEDEA', 'painted wood'),
        uppers('upper cabinets', 210, 120, '#EEEDEA', 'painted wood'),
        island(300, 270, 260, 110, oak, 'oak veneer', top('Carrara marble', '#EEEEEC', 'None', '#EEEEEC'), ['fruit bowl', 'vase with flowers']),
        ...stools([210, 270, 330, 390], 355, 48, 95, '#B08A5E', 'white oak', 'Windsor counter stool'),
        zone(320, 200, 92, 186, 'Tiles', '#F2F1EE'),
        ...lights('glass lantern pendant', 'PendantLight', [250, 350], 270, 35, 85, '#2A2A2A', 'blackened steel'),
      ]
    },
  },
  {
    name: 'Bold Blue Cabinets', width: 6.5, length: 5.5, height: 2.8, wall: '#D9D4CA', floor: '#C29660',
    fittings: fittings({ tiles: 'LargeFormat' }),
    items: (W, L) => {
      const navy = '#2E3E5C'
      const back = top('bold-veined marble', '#ECEBE8', 'WorktopUp', '#ECEBE8')

      return [
        door(L),
        tall('double tall cabinet', 60, 120, navy, 'painted wood', 250),
        run('base cabinets', 190, 140, navy, 'painted wood', back, ['fruit bowl']),
        base({ label: 'large range cooker', shape: 'Box', x: 315, y: 30, width: 110, depth: 60, height: 90, color: '#C8C8C8', material: 'stainless steel', decorations: ['pots'] }),
        run('base cabinets', 425, 110, navy, 'painted wood', back),
        tall('double tall cabinet', 540, 120, navy, 'painted wood', 250),
        base({ label: 'glass-front tall cabinet', shape: 'Box', x: W * 100 - 30, y: 190, width: 120, depth: 60, height: 250, rotation: 90, color: navy, material: 'painted wood' }),
        base({ label: 'base cabinets', shape: 'Box', x: W * 100 - 30, y: 330, width: 160, depth: 60, height: 90, rotation: 90, color: navy, material: 'painted wood', worktop: back, decorations: ['fruit bowl'] }),
        hood('metal canopy range hood', 315, 120, '#4A4A4A', ''),
        island(300, 300, 280, 120, '#6B4A2E', 'walnut', top('bold-veined marble', '#ECEBE8', 'None', '#ECEBE8'), ['vase with flowers', 'decorative tray'], 'kitchen island with legs'),
        base({ label: 'full-height marble slab wall', shape: 'WallBox', x: 315, y: 0, width: 220, depth: 2, height: 160, wall: 0, elevation: 92, color: '#ECEBE8', material: 'bold-veined marble' }),
        base({ label: 'French window', shape: 'Window', x: 470, y: 0, width: 100, depth: 10, height: 220, wall: 1, elevation: 0, color: '#2A2A2A', material: 'aluminium' }),
        ...stools([210, 270, 330, 390], 388, 48, 100, '#2A2A2A', 'upholstered fabric'),
        ...lights('starburst chandelier', 'Chandelier', [300], 300, 90, 100, '#C9A86A', 'brushed brass'),
      ]
    },
  },
  {
    name: 'Layered Elegance', width: 7, length: 5.5, height: 2.8, wall: '#EDECE8', floor: '#B08A64',
    fittings: fittings({ fronts: 'Slab' }),
    items: (W, L) => {
      const oak = '#B08A64'
      const back = top('quartz', '#F2F0EB', 'WorktopUp', '#F2F0EB')

      return [
        door(L),
        tall('double tall cabinet', 80, 160, oak, 'oak veneer', 250),
        run('base cabinets', 230, 140, oak, 'oak veneer', back, ['fruit bowl']),
        base({ label: 'cooker', shape: 'Box', x: 345, y: 30, width: 90, depth: 60, height: 90, color: '#C8C8C8', material: 'stainless steel' }),
        run('base cabinets', 425, 70, oak, 'oak veneer', back),
        tall('double tall cabinet', 580, 240, oak, 'oak veneer', 250),
        hood('plaster range hood', 345, 110, '#F4F2EE', 'painted plaster'),
        uppers('upper cabinets', 230, 140, oak, 'oak veneer', 100),
        uppers('upper cabinet', 425, 70, oak, 'oak veneer', 100),
        island(350, 290, 380, 110, '#1E1E1E', 'matt lacquer', top('quartz', '#F2F0EB', 'None', '#F2F0EB'), ['fruit bowl', 'vase with flowers', 'potted herbs'], 'waterfall kitchen island'),
        ...stools([190, 270, 350, 430, 510], 373, 50, 90, '#F0EDE6', 'bouclé', 'curved-back counter stool on a metal frame'),
        ...lights('clear glass globe pendant', 'PendantLight', [230, 350, 470], 290, 38, 85, '#C9A86A', 'brushed brass'),
      ]
    },
  },
  {
    name: 'Clever Storage', width: 6, length: 5, height: 2.8, wall: '#F3EEE4', floor: '#C4A07A',
    fittings: fittings({}),
    items: (W, L) => {
      const white = '#F2EFE8'
      const back = top('quartz', '#EDE6DA', 'WorktopUp', '#EDE6DA')

      return [
        door(L),
        base({ label: 'window', shape: 'Window', x: 330, y: 0, width: 120, depth: 10, height: 130, wall: 3, elevation: 100, color: '#F4F1EA', material: 'painted wood' }),
        run('short base cabinets', 60, 120, white, 'painted wood', back, ['potted herbs']),
        base({ label: 'American fridge freezer', shape: 'Box', x: 165, y: 35, width: 90, depth: 70, height: 200, color: '#B9B9B9', material: 'stainless steel' }),
        tall('double tall cabinet', 270, 120, '#A9B5A0', 'painted wood', 230),
        base({ label: 'range cooker', shape: 'Box', x: 375, y: 30, width: 90, depth: 60, height: 90, color: '#C8C8C8', material: 'stainless steel', decorations: ['pots'] }),
        run('base cabinets', 510, 180, white, 'painted wood', back, ['cutting boards', 'utensil holder']),
        hood('plaster range hood', 375, 120, '#F7F4EE', 'painted plaster'),
        uppers('upper cabinets', 510, 120, white, 'painted wood', 80),
        island(330, 290, 240, 100, '#C49A6C', 'oak veneer', top('quartz', '#EDE6DA', 'None', '#EDE6DA'), ['vase with flowers', 'fruit bowl', 'potted herbs'], 'kitchen island with open shelves'),
        ...stools([250, 330, 410], 368, 50, 95, '#C2A26E', 'rattan', 'woven barrel-back counter stool with oak legs'),
        ...lights('dome pendant light', 'PendantLight', [270, 390], 290, 42, 80, '#9C9A96', 'ceramic'),
      ]
    },
  },
]

const made = []

for (const k of kitchens) {
  const plan = await (await fetch('/api/plans?ai=Real', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: k.name, roomType: 'Kitchen', width: k.width, length: k.length, height: k.height, wallColor: k.wall, floorColor: k.floor, floorType: 'Wood', furnish: false }),
  })).json()
  const items = k.items(k.width, k.length).map((i) => ({ ...i, decorations: i.decorations?.filter(Boolean) ?? null }))
  const finish = { ...plan.finish, fittings: k.fittings, timeOfDay: 'Morning' }
  const body = { name: k.name, width: k.width, length: k.length, height: k.height, wallColor: k.wall, floorColor: k.floor, floorType: 'Wood', view: 0, corner: 'None', items, outline: plan.outline, finish, cameraSpot: null }
  const saved = await fetch(`/api/plans/${plan.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

  made.push({ name: k.name, id: plan.id, status: saved.status, error: saved.ok ? '' : (await saved.text()).slice(0, 300) })
}

JSON.stringify(made)
