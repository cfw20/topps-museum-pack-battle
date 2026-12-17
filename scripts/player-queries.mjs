export const QUERIES = {
  ronaldo: ['Ronaldo Nazario', 'Ronaldo Luis Nazario de Lima'],
  'vini jr': ['Vinicius Junior'],
  'neymar jr': ['Neymar'],
  pedri: ['Pedri Gonzalez', 'Pedro Gonzalez Lopez'],
  gavi: ['Pablo Martin Paez Gavira', 'Gavi Paez'],
  rodri: ['Rodrigo Hernandez Cascante'],
  deco: ['Deco Barcelona', 'Deco Porto', 'Anderson Luis de Souza', 'Deco Sousa'],
  raul: ['Raul Gonzalez', 'Raul Blanco', 'Raul Gonzalez Blanco'],
  savinho: ['Savio Moreira de Oliveira', 'Savinho'],
  kaka: ['Ricardo Izecson dos Santos Leite', 'Kaka'],
  'xavi hernandez': ['Xavi Hernandez', 'Xavi Barcelona', 'Xavi Hernandez Creus', 'Xavier Hernandez Creus'],
  'estevao willian': ['Estevao', 'Estevao Willian'],
  'sergio aguero': ['Sergio Aguero'],
  'luis diaz': ['Luis Diaz'],
  'thiago alcantara': ['Thiago Alcantara'],
  'heung min son': ['Son Heung-min', 'Heung-Min Son'],
  'kang in lee': ['Lee Kang-in'],
  'samuel eto o': ['Samuel Etoo', "Samuel Eto'o"],
  'pierre emerick aubameyang': ['Pierre-Emerick Aubameyang'],
  'joao pedro': ['Joao Pedro Junqueira', 'Joao Pedro Chelsea'],
  vitinha: ['Vitor Ferreira', 'Vitinha'],
  rodrygo: ['Rodrygo Goes'],
  'martin odegaard': ['Martin Odegaard'],
  'kylian mbappe': ['Kylian Mbappe'],
  'ousmane dembele': ['Ousmane Dembele'],
  'desire doue': ['Desire Doue'],
  'zinedine zidane': ['Zinedine Zidane'],
  'zlatan ibrahimovic': ['Zlatan Ibrahimovic'],
  romario: ['Romario'],
  'luis figo': ['Luis Figo'],
  'ruben dias': ['Ruben Dias'],
  'mateo kovacic': ['Mateo Kovacic'],
  'pavel nedved': ['Pavel Nedved'],
  'rudi voller': ['Rudi Voller'],
  'hakan calhanoglu': ['Hakan Calhanoglu'],
  'fermin lopez': ['Fermin Lopez'],
  'fabian ruiz': ['Fabian Ruiz'],
  'joao neves': ['Joao Neves'],
  'julian alvarez': ['Julian Alvarez'],
  'jeremy doku': ['Jeremy Doku'],
  'dusan vlahovic': ['Dusan Vlahovic'],
  'nicolo barella': ['Nicolo Barella'],
  'jobe bellingham': ['Jobe Bellingham'],
  'jude bellingham': ['Jude Bellingham'],
  'lamine yamal': ['Lamine Yamal'],
  'xabi alonso': ['Xabi Alonso'],
  'sir david beckham': ['David Beckham'],
}

export const BORN = {
  ronaldo: '1976',
  pedri: '2002',
  gavi: '2004',
  rodri: '1996',
  savinho: '2004',
  deco: '1977',
  raul: '1977',
  'xavi hernandez': '1980',
  vitinha: '2000',
  'joao pedro': '2001',
}

export const PLAYING_SEARCH = {
  'zinedine zidane': 'Zinedine Zidane France national football team',
  ronaldo: 'Ronaldo Brazil 2002',
  'david beckham': 'David Beckham England 2006',
  'thierry henry': 'Thierry Henry Arsenal',
  'frank lampard': 'Frank Lampard Chelsea',
  'steven gerrard': 'Steven Gerrard Liverpool',
  'xabi alonso': 'Xabi Alonso Liverpool',
  'paolo maldini': 'Paolo Maldini Milan',
  'diego maradona': 'Diego Maradona Argentina',
  'bobby charlton': 'Bobby Charlton England',
}

export function queriesFor(key, name) {
  const ascii = name.normalize('NFD').replace(/\p{M}/gu, '')
  const list = [...(QUERIES[key] || [])]
  if (!list.includes(name)) list.push(name)
  if (ascii !== name && !list.includes(ascii)) list.push(ascii)
  return [...new Set(list)]
}
