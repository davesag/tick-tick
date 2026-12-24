// A small unbundled world shared by the engine and offline upload tests.
export const delivery = {
  version: 1, title: 'Dispatch', intro: 'Deliver a parcel and start the van.', hp: 1, start: 'office',
  goal: { name: 'van', at: 'office', key: 'keys', locked: 'Keys required.', success: { title: 'Away', text: 'Off you go.' } },
  places: {
    office: { name: 'Office', north: 'yard', text: 'The printer is idle.', commands: { 'print label': ['run printer'] } },
    yard: { name: 'Yard', north: 'store' },
    store: { name: 'Store', requires: { quest: 'deliver', blocked: 'Staff only.' } }
  },
  quests: {
    print: { at: 'office', command: 'print label', text: 'Label ready.', roomText: 'A label sits in the tray.' },
    wrap: { at: 'office', after: 'print', command: 'wrap parcel', text: 'Parcel wrapped.', roomText: 'The tray is empty.' },
    deliver: { at: 'yard', command: 'give parcel', item: 'box', consume: true, text: 'Signed for.' }
  },
  items: {
    phone: { at: 'office', name: 'phone', kind: 'fixture', text: 'Print a label first.' },
    box: { at: { quest: 'wrap' }, name: 'parcel', kind: 'prop', text: 'A gift.' },
    keys: { at: 'store', name: 'keys', kind: 'key' }
  },
  patrol: {
    name: 'porter', route: ['store', 'store', 'yard'], until: 'deliver',
    resting: 'On break.', waiting: 'Waiting in the yard.', caught: { title: 'Caught', text: 'Go home.' }
  },
  deadline: {
    name: 'Pickup', turns: 4, step: -1, unit: 'min', until: 'wrap',
    stages: [{ turn: 3, text: 'Last call!' }], failure: { title: 'Missed', text: 'The courier left.' }
  }
}
