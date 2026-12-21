export const services = [
  { id: 1, name: 'House Shifting' },
  { id: 2, name: 'Office Shifting' },
  { id: 3, name: 'Vehicle Transport' },
];

export const providers = [
  { id: 1, name: 'SafeMove Packers' },
  { id: 2, name: 'QuickShift Movers' },
  { id: 3, name: 'CityCarry Logistics' },
  { id: 4, name: 'HomeLine Relocation' },
  { id: 5, name: 'OfficeEase Movers' },
  { id: 6, name: 'DeskShift Services' },
  { id: 7, name: 'MetroHaul Transport' },
  { id: 8, name: 'SwiftLoad Carriers' },
];

export function serviceLabel(id) {
  const service = services.find(item => item.id === id);
  return service ? `Service ${id}: ${service.name}` : `Service ${id}`;
}

export function providerLabel(id) {
  const provider = providers.find(item => item.id === id);
  return provider ? `Provider ${id}: ${provider.name}` : `Provider ${id}`;
}
