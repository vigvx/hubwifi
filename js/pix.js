// Gera o BR Code Pix estático (padrão EMV do Banco Central)
function tlv(id, valor) {
  return id + String(valor.length).padStart(2, '0') + valor;
}

function crc16(texto) {
  let crc = 0xFFFF;
  for (let i = 0; i < texto.length; i++) {
    crc ^= texto.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1);
      crc &= 0xFFFF;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

// Nome e cidade: sem acentos nem símbolos, em maiúsculas, com limite de tamanho
function limpar(texto, max) {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9 ]/g, '').toUpperCase().trim().slice(0, max);
}

function gerarBRCode({ chave, nome, cidade, valor }) {
  const conta = tlv('00', 'br.gov.bcb.pix') + tlv('01', chave);
  let p = tlv('00', '01') + tlv('01', '11') + tlv('26', conta) +
          tlv('52', '0000') + tlv('53', '986');
  if (valor) p += tlv('54', Number(valor).toFixed(2));
  p += tlv('58', 'BR') + tlv('59', limpar(nome, 25)) +
       tlv('60', limpar(cidade, 15)) + tlv('62', tlv('05', '***'));
  p += '6304';
  return p + crc16(p);
}
