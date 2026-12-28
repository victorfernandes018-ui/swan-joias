// Catálogo da loja. Nomes, preços e descrições são de exemplo: troque aqui e rode "npm run build".
// O id liga o produto ao modelo 3D (src/joias.js) e às fotos (assets/produtos/<id>.webp).
export const CATEGORIAS = { aneis: 'Anéis', colares: 'Colares', brincos: 'Brincos', pulseiras: 'Pulseiras', tiaras: 'Tiaras' };
export const CORTES = { redonda: 'Brilhante', coracao: 'Coração', esmeralda: 'Esmeralda', princesa: 'Princesa', gota: 'Gota', navete: 'Navete', oval: 'Oval' };
export const PRODUTOS = [
  { id: 'colar-cisne', nome: 'Colar Cisne com pérola', preco: 219, cat: 'colares', corte: 'redonda', novo: 1, desc: 'O pescoço do cisne faz a curva inteira e guarda uma pérola. Corrente de 45 cm.' },
  { id: 'anel-oval', nome: 'Anel Oval com brilhantes no aro', preco: 189, cat: 'aneis', corte: 'oval', novo: 1, desc: 'Uma zircônia oval em quatro garras, com seis pedrinhas de cada lado.' },
  { id: 'brincos-orvalho', nome: 'Brincos Orvalho', preco: 249, cat: 'brincos', corte: 'gota', novo: 1, desc: 'Gotas azuis e transparentes em correntes de alturas diferentes. Têm 5 cm de queda.' },
  { id: 'pulseira-riviera', nome: 'Pulseira Riviera quadrada', preco: 239, cat: 'pulseiras', corte: 'princesa', novo: 1, desc: 'Zircônias quadradas lado a lado, na volta toda do pulso. 18 cm.' },
  { id: 'anel-cisne', nome: 'Anel Cisne', preco: 199, cat: 'aneis', corte: 'gota', novo: 1, desc: 'O aro sobe, vira pescoço e termina na cabeça do cisne. As plumas ficam do outro lado da pedra.' },
  { id: 'colar-coracao', nome: 'Colar Dois Cisnes', preco: 209, cat: 'colares', corte: 'coracao', novo: 1, desc: 'Dois cisnes encostam o bico e seguram um coração de zircônia. Corrente de 45 cm.' },
  { id: 'brincos-coracao', nome: 'Brincos Coração', preco: 129, cat: 'brincos', corte: 'coracao', novo: 1, desc: 'Um par de zircônias em coração, com 8 mm. Fecho de tarraxa.' },
  { id: 'bracelete-revoada', nome: 'Bracelete Revoada', preco: 279, cat: 'pulseiras', corte: 'gota', novo: 1, desc: 'Plumas de prata em fila, com uma gota champanhe no centro. Aberto atrás, ajusta no pulso.' },
  { id: 'anel-esmeralda', nome: 'Anel Solitário esmeralda', preco: 179, cat: 'aneis', corte: 'esmeralda', desc: 'Uma única zircônia retangular, de cantos cortados, sobre um aro liso.' },
  { id: 'colar-riviera', nome: 'Colar Riviera', preco: 389, cat: 'colares', corte: 'redonda', desc: 'Zircônias redondas que crescem até o centro do colo. 42 cm.' },
  { id: 'argolas', nome: 'Argolas cravejadas', preco: 159, cat: 'brincos', corte: 'redonda', desc: 'Argolas de 2,5 cm com zircônias por fora.' },
  { id: 'pulseira-perolas', nome: 'Pulseira de pérolas', preco: 149, cat: 'pulseiras', corte: 'redonda', desc: 'Corrente fina com seis pérolas e três zircônias. 18 cm.' },
  { id: 'anel-navetes', nome: 'Anel Folhas', preco: 169, cat: 'aneis', corte: 'navete', desc: 'Onze navetes em ziguezague, como folhas num galho fino.' },
  { id: 'colar-gota', nome: 'Colar Gota', preco: 139, cat: 'colares', corte: 'gota', desc: 'Uma gota de zircônia pendurada em um ponto de luz. Corrente de 45 cm.' },
  { id: 'brincos-asa', nome: 'Brincos Asa', preco: 229, cat: 'brincos', corte: 'redonda', desc: 'As duas asas do cisne, uma para cada lado do rosto. Têm 4 cm.' },
  { id: 'anel-meia-alianca', nome: 'Meia aliança', preco: 149, cat: 'aneis', corte: 'redonda', desc: 'Quinze zircônias na metade de cima do aro. Bom para usar junto com outro anel.' },
  { id: 'tiara-odette', nome: 'Tiara Odette', preco: 690, cat: 'tiaras', corte: 'gota', desc: 'Dois cisnes frente a frente, plumas e pérolas. Para casamento, formatura e palco.' },
];
