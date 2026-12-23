<script module lang="ts">
  // Satu keluarga ikon: Phosphor tebal, hanya yang dipakai. Ikon layar pengelolaan ada di ikon-kelola.ts.
  const berkas = import.meta.glob<string>(
    [
      '/node_modules/@phosphor-icons/core/assets/bold/{arrow-left,backspace,bank,barcode,caret-down,caret-right,caret-up,check,cloud-check,cloud-slash,device-mobile,grid-four,hand-coins,magnifying-glass,minus,moon,pause,percent,plus,printer,rows,storefront,sun,trash,user,warning,whatsapp-logo,x}-bold.svg',
    ],
    { eager: true, query: '?raw', import: 'default' },
  )
  const IKON: Record<string, string> = {}
  /** Layar yang dimuat belakangan membawa ikonnya sendiri lewat sini. */
  export function pasangIkon(berkas: Record<string, string>) {
    for (const [jalur, isi] of Object.entries(berkas))
      IKON[jalur.split('/').pop()!.replace('-bold.svg', '')] = isi.replace(/^<svg[^>]*>|<\/svg>\s*$/g, '')
  }
  pasangIkon(berkas)
</script>

<script lang="ts">
  let { nama, ukuran = 20 }: { nama: string; ukuran?: number } = $props()
</script>

<svg width={ukuran} height={ukuran} viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">{@html IKON[nama]}</svg>

<style>
  svg {
    display: block;
    flex: none;
  }
</style>
