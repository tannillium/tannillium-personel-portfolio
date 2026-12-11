BG = '#0e100e'
ICONS = {
 'Backpack': '<path d="M26 17v-4a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v4"/><path d="M18 17h28a4 4 0 0 1 4 4v31a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4V21a4 4 0 0 1 4-4z"/><path d="M14 27c10 7 26 7 36 0"/><path d="M32 31v5"/><path d="M22 42h20v9H22z"/>',
 'Backpack · open': '<path d="M14 28v24a4 4 0 0 0 4 4h28a4 4 0 0 0 4-4V28"/><path d="M14 28h36"/><path d="M14 28c1-9 8-15 18-15s17 6 18 15"/><path d="M22 42h20v9H22z"/><path d="M32 3v5M21 7l3 4M43 7l-3 4"/>',
 'Flashlight': '<path d="M6 27h28v10H6z"/><path d="M34 24l10-5v26l-10-5z"/><path d="M44 19v26"/><path d="M16 27v-3h6v3"/><path d="M50 24l8-4M50 32h9M50 40l8 4"/>',
 'Paper plane': '<path d="M6 30L58 10 40 54 30 36z"/><path d="M30 36L58 10"/><path d="M30 36l-2 12 8-6"/>',
 'Beach ball': '<circle cx="32" cy="32" r="24"/><path d="M32 8c-11 7-11 41 0 48M32 8c11 7 11 41 0 48"/><path d="M9 26c14-4 32-4 46 0"/><circle cx="32" cy="32" r="3"/><path d="M17 19a18 18 0 0 1 6-6"/>',
 'Astro-cat': f'<path d="M42 50c8 0 10-6 15-11"/><path d="M22 40h20v12a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4z" fill="{BG}"/><path d="M27 56v5M37 56v5"/><path d="M22 44l-7 4M42 44l7-4"/><circle cx="32" cy="23" r="16" fill="{BG}"/><path d="M24 25v-9l5 4h6l5-4v9a8 7 0 0 1-16 0z"/><path d="M29 24h.01M35 24h.01"/><path d="M20 15a14 14 0 0 1 6-5"/>',
 'Black hole': f'<ellipse cx="32" cy="32" rx="29" ry="9"/><circle cx="32" cy="32" r="10" fill="{BG}"/><path d="M3 32a29 9 0 0 0 58 0"/><path d="M32 26a6 6 0 1 1-6 6"/><path d="M8 20l3 2M54 44l3 2"/>',
 'Chilli': '<path d="M20 20c12 0 16 8 18 18s8 16 20 20c-16 3-35-6-39-25-1-6-1-10 1-13z"/><path d="M20 20c-1-5 1-9 5-11"/><path d="M14 21c3-2 9-2 12 0"/><path d="M24 28c1 6 3 11 7 15"/>',
 'Duck': '<circle cx="25" cy="21" r="9"/><path d="M16 21H8l7 5"/><path d="M27 19h.01"/><path d="M20 30c-7 4-8 13-3 19 5 6 14 8 24 7s17-8 17-17c-5 2-11 2-15-3"/><path d="M30 41c5 4 11 4 15 0"/>',
 'Coffee': '<path d="M12 26h28v22a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6z"/><path d="M40 32h4a6 6 0 0 1 0 12h-4"/><path d="M20 19c-2-3 2-5 0-8M27 19c-2-3 2-5 0-8M34 19c-2-3 2-5 0-8"/>',
 'Satellite': '<path d="M27 22h10v20H27z"/><path d="M4 26h16v12H4zM44 26h16v12H44z"/><path d="M12 26v12M52 26v12"/><path d="M20 32h7M37 32h7"/><path d="M26 22c0-7 12-7 12 0"/><path d="M32 15V9"/>',
}
def svg(name, size, color='#ece8de', width=2.4):
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 64 64" fill="none" stroke="{color}" stroke-width="{width}" '
            f'stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="{name}">{ICONS[name]}</svg>')
