// =============================================
//  PREVISÃO DO TEMPO — Open-Meteo API
//  Disciplina: Desenvolvimento de Software I
//  API: https://open-meteo.com (sem chave de API!)
// =============================================

// ---- Seletores ----
const select        = document.getElementById('cidadeSelect');
const btnVer        = document.querySelector('button');
const divLoading    = document.getElementById('loading');
const divErro       = document.getElementById('erro');
const cardAtual     = document.getElementById('cardAtual');
const previsaoGrid  = document.getElementById('previsaoGrid');
const tituloPrevisao= document.getElementById('tituloPrevisao');

// ---- Mapeamento de código WMO → emoji + descrição ----
// A Open-Meteo retorna um "weathercode" numérico (padrão WMO).
// Este objeto converte o código em texto e emoji legíveis.
const CONDICOES = {
  0:  { emoji: '☀️',  desc: 'Céu limpo' },
  1:  { emoji: '🌤',  desc: 'Predominantemente limpo' },
  2:  { emoji: '⛅',  desc: 'Parcialmente nublado' },
  3:  { emoji: '☁️',  desc: 'Nublado' },
  45: { emoji: '🌫',  desc: 'Névoa' },
  48: { emoji: '🌫',  desc: 'Névoa com geada' },
  51: { emoji: '🌦',  desc: 'Chuvisco leve' },
  53: { emoji: '🌦',  desc: 'Chuvisco moderado' },
  55: { emoji: '🌧',  desc: 'Chuvisco intenso' },
  61: { emoji: '🌧',  desc: 'Chuva leve' },
  63: { emoji: '🌧',  desc: 'Chuva moderada' },
  65: { emoji: '🌧',  desc: 'Chuva forte' },
  71: { emoji: '🌨',  desc: 'Neve leve' },
  73: { emoji: '🌨',  desc: 'Neve moderada' },
  75: { emoji: '❄️',  desc: 'Neve intensa' },
  80: { emoji: '🌦',  desc: 'Pancadas de chuva' },
  81: { emoji: '🌧',  desc: 'Chuva com pancadas' },
  82: { emoji: '⛈',  desc: 'Tempestade' },
  95: { emoji: '⛈',  desc: 'Trovoada' },
  96: { emoji: '⛈',  desc: 'Trovoada com granizo' },
  99: { emoji: '⛈',  desc: 'Trovoada forte com granizo' },
};

// Nomes curtos dos dias da semana
const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

// ---- Função principal ----
async function buscarClima() {

  // 1. Lê a opção selecionada (formato: "lat,lon,NomeDaCidade")
  const valor = select.value;
  if (!valor) {
    mostrarErro('Por favor, selecione uma cidade.');
    return;
  }

  // 2. Desestrutura latitude, longitude e nome da cidade
  const [lat, lon, nomeCidade] = valor.split(',');

  // 3. Reseta UI
  ocultarErro();
  ocultarResultados();
  mostrarLoading(true);
  ativarBotao(false);

  try {
    // 4. Monta a URL da Open-Meteo
    //    Parâmetros escolhidos:
    //    - current: temperatura, sensação, umidade, vento, precipitação, weathercode
    //    - daily: temperaturas máx/mín, precipitação e código do tempo por dia
    //    - timezone: ajusta para o horário de Brasília
    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.searchParams.set('latitude',  lat);
    url.searchParams.set('longitude', lon);
    url.searchParams.set('current',   [
      'temperature_2m',
      'apparent_temperature',
      'relative_humidity_2m',
      'wind_speed_10m',
      'precipitation',
      'weathercode',
    ].join(','));
    url.searchParams.set('daily', [
      'temperature_2m_max',
      'temperature_2m_min',
      'precipitation_sum',
      'weathercode',
    ].join(','));
    url.searchParams.set('timezone',        'America/Sao_Paulo');
    url.searchParams.set('forecast_days',   '5');
    url.searchParams.set('wind_speed_unit', 'kmh');

    // 5. Realiza a requisição
    const resposta = await fetch(url);
    if (!resposta.ok) throw new Error(`Erro HTTP: ${resposta.status}`);

    const dados = await resposta.json();

    // 6. Exibe os dados
    exibirAtual(dados.current, nomeCidade);
    exibirPrevisao(dados.daily);

  } catch (erro) {
    console.error('Erro ao consultar Open-Meteo:', erro);
    mostrarErro('Não foi possível buscar os dados. Verifique sua conexão.');

  } finally {
    mostrarLoading(false);
    ativarBotao(true);
  }
}

// ---- Exibe o clima atual ----
function exibirAtual(current, nomeCidade) {
  const condicao = CONDICOES[current.weathercode] || { emoji: '🌡', desc: 'Desconhecido' };

  document.getElementById('nomeCidade').textContent = `${condicao.emoji}  ${nomeCidade}`;
  document.getElementById('tempAtual').textContent  = `${Math.round(current.temperature_2m)}°C`;
  document.getElementById('descricaoAtual').textContent = condicao.desc;
  document.getElementById('sensacao').textContent   = `${Math.round(current.apparent_temperature)}°C`;
  document.getElementById('umidade').textContent    = `${current.relative_humidity_2m}%`;
  document.getElementById('vento').textContent      = `${Math.round(current.wind_speed_10m)} km/h`;
  document.getElementById('chuva').textContent      = `${current.precipitation} mm`;

  cardAtual.style.display = 'flex';
}

// ---- Exibe a previsão de 5 dias ----
function exibirPrevisao(daily) {
  previsaoGrid.innerHTML = ''; // limpa cards anteriores

  // daily.time é um array de strings no formato "YYYY-MM-DD"
  for (let i = 0; i < daily.time.length; i++) {
    const data      = new Date(daily.time[i] + 'T12:00:00'); // força horário local
    const diaNome   = DIAS_SEMANA[data.getDay()];
    const condicao  = CONDICOES[daily.weathercode[i]] || { emoji: '🌡', desc: '—' };
    const max       = Math.round(daily.temperature_2m_max[i]);
    const min       = Math.round(daily.temperature_2m_min[i]);
    const chuva     = daily.precipitation_sum[i];

    // Cria o card do dia dinamicamente
    const card = document.createElement('div');
    card.classList.add('dia-card');
    card.innerHTML = `
      <div class="dia-nome">${diaNome}</div>
      <div class="dia-emoji">${condicao.emoji}</div>
      <div class="dia-max">${max}°</div>
      <div class="dia-min">${min}°</div>
      <div class="dia-chuva">💧 ${chuva} mm</div>
    `;
    previsaoGrid.appendChild(card);
  }

  tituloPrevisao.style.display = 'block';
}

// ---- Helpers de UI ----

function mostrarErro(msg) {
  divErro.textContent   = '⚠️ ' + msg;
  divErro.style.display = 'block';
}

function ocultarErro() {
  divErro.style.display = 'none';
}

function ocultarResultados() {
  cardAtual.style.display      = 'none';
  previsaoGrid.innerHTML       = '';
  tituloPrevisao.style.display = 'none';
}

function mostrarLoading(ativo) {
  divLoading.style.display = ativo ? 'flex' : 'none';
}

function ativarBotao(ativo) {
  btnVer.textContent = ativo ? 'Ver clima' : 'Buscando...';
  btnVer.classList.toggle('loading', !ativo);
}
