// Aviso de privacidade e consentimento (LGPD). Aparece na primeira abertura e pelo botão
// "Privacidade" no rodapé. Aceitar ou recusar não muda nada no uso da trilha: só decide se os
// dados de uso são enviados (ver docs/privacidade.md).
import { consentimento, turma, definirConsentimento } from './telemetry.js';

const PRAZO = 'até o fim do semestre 2026.2, quando serão apagados';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function html(decisao) {
  const atual = decisao === 'aceito'
    ? '<p class="cs-atual" role="status">Sua escolha atual: <strong>envio aceito</strong>.</p>'
    : decisao === 'recusado'
      ? '<p class="cs-atual" role="status">Sua escolha atual: <strong>envio recusado</strong>.</p>'
      : '';
  return `
  <form method="dialog" class="cs-corpo">
    <h2 id="cs-titulo" tabindex="-1">Antes de começar: seus dados de uso</h2>
    <div id="cs-texto">
      <p>O Codei faz parte da disciplina IMD0253 (UFRN/IMD). Para avaliar e melhorar a trilha, o grupo gostaria de registrar como ela é usada.</p>
      <ul>
        <li><strong>O que é registrado:</strong> respostas do nivelamento, tentativas, erros, dicas pedidas, tempo em cada desafio e o texto das reflexões (minute paper) que você enviar.</li>
        <li><strong>O que não é registrado:</strong> nome, e-mail, matrícula ou qualquer dado que identifique você. O app usa um código aleatório, guardado só neste aparelho.</li>
        <li><strong>Atenção:</strong> não escreva dados pessoais nas reflexões, porque o texto é enviado.</li>
        <li><strong>Quem vê e por quanto tempo:</strong> só a equipe do grupo, para o trabalho da disciplina, ${PRAZO}.</li>
        <li><strong>Se recusar:</strong> você usa a trilha normalmente. Nada é enviado; seu progresso fica só neste aparelho.</li>
      </ul>
    </div>
    ${atual}
    <label for="cs-turma" class="cs-label">Turma <span class="cs-opc">(opcional, ex.: BTI 2026.2)</span></label>
    <div class="field"><input id="cs-turma" type="text" maxlength="40" autocomplete="off" value="${esc(turma() || '')}"></div>
    <p class="cs-nota">Você pode mudar de ideia quando quiser no botão <strong>Privacidade</strong>, no rodapé.</p>
    <div class="actions cs-acoes">
      <button class="btn primary" id="cs-aceitar" value="aceito" type="submit">Aceitar envio</button>
      <button class="btn ghost" id="cs-recusar" value="recusado" type="submit">Recusar envio</button>
    </div>
  </form>`;
}

let dialogo = null;

function abrir({ obrigatorio }) {
  const anterior = document.activeElement;
  if (!dialogo) {
    dialogo = document.createElement('dialog');
    dialogo.id = 'consentimento';
    dialogo.className = 'cs';
    dialogo.setAttribute('aria-labelledby', 'cs-titulo');
    dialogo.setAttribute('aria-describedby', 'cs-texto');
    document.body.appendChild(dialogo);
  }
  const decisao = consentimento();
  dialogo.innerHTML = html(decisao);

  // Na primeira abertura a escolha é obrigatória: Esc não fecha sem decidir.
  dialogo.oncancel = e => { if (obrigatorio) e.preventDefault(); };
  dialogo.onclose = () => {
    const v = dialogo.returnValue;
    if (v === 'aceito' || v === 'recusado') {
      definirConsentimento(v === 'aceito', dialogo.querySelector('#cs-turma').value);
      anunciar(v === 'aceito' ? 'Obrigado! O envio dos dados de uso foi aceito.' : 'Envio recusado. Você usa a trilha normalmente.');
    }
    // Devolve o foco para onde estava (ou para o botão principal da tela).
    const alvo = (anterior && anterior !== document.body && document.contains(anterior)) ? anterior
      : document.querySelector('#view [data-autofocus]') || document.querySelector('#view [tabindex="-1"]');
    if (alvo) alvo.focus({ preventScroll: true });
  };
  dialogo.returnValue = '';
  dialogo.showModal();
  dialogo.querySelector('#cs-titulo').focus();
}

function anunciar(msg) {
  const l = document.getElementById('live');
  if (!l) return;
  l.textContent = '';
  setTimeout(() => { l.textContent = msg; }, 30);
}

export function iniciarConsentimento() {
  // Botão "Privacidade" no rodapé, junto de "Mapa da trilha" e "Ficha técnica".
  const grupo = document.querySelector('.foot .grp');
  if (grupo && !document.getElementById('btnPriv')) {
    const b = document.createElement('button');
    b.className = 'link'; b.id = 'btnPriv'; b.type = 'button'; b.textContent = 'Privacidade';
    b.onclick = () => abrir({ obrigatorio: false });
    grupo.appendChild(b);
  }
  if (!consentimento()) abrir({ obrigatorio: true });
}
