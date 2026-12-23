import { pasangIkon } from './Ikon.svelte'

/** Ikon layar pengelolaan, terpisah supaya tidak menambah unduhan pertama. Impor berkas ini dari layar yang memakainya. */
pasangIkon(
  import.meta.glob<string>(
    [
      '/node_modules/@phosphor-icons/core/assets/bold/{address-book,archive,arrow-bend-up-right,monitor,clock-counter-clockwise,copy,dots-three-vertical,list-checks,arrow-counter-clockwise,arrow-down,arrow-up,arrows-clockwise,calendar-blank,camera,caret-down,chart-bar,clipboard-text,clock,cloud-arrow-down,cloud-arrow-up,cube,currency-circle-dollar,database,download-simple,export,file-csv,floppy-disk,funnel,gear,image,info,key,lock,note-pencil,package,palette,pencil-simple,phone,plugs,plugs-connected,receipt,scales,share-network,sign-out,sort-ascending,stack,tag,toggle-right,truck,upload-simple,user-plus,users,wallet,warehouse}-bold.svg',
    ],
    { eager: true, query: '?raw', import: 'default' },
  ),
)
