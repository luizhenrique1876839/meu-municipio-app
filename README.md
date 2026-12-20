# Meu Município

Aplicativo mobile em React Native + Expo para consultar municípios de Pernambuco na API de Localidades do IBGE, obter coordenadas GPS do dispositivo e salvar registros no backend.

## Requisitos
- Node.js LTS instalado no computador.
- Expo Go instalado no celular Android.
- Computador e celular conectados à mesma rede Wi-Fi.
- Backend do projeto em execução.

## Instalação
1. Clone este repositório.
2. No terminal, entre na pasta do projeto.
3. Execute `npm install`.
4. Abra `src/services/api.js` e troque `192.168.0.10` pelo IPv4 do computador. No Windows, descubra o endereço executando `ipconfig` e procurando "Endereço IPv4" da rede Wi-Fi.
5. Inicie o backend conforme as instruções do repositório meu-municipio-backend.
6. Execute `npx expo start`.
7. Abra o Expo Go no Android e leia o QR Code exibido no terminal.

## Como usar
1. Escolha um município na lista carregada da API oficial do IBGE.
2. Abra a tela de localização e permita o acesso ao GPS.
3. Obtenha as coordenadas e salve o registro no servidor.
4. Abra Histórico para consultar os registros persistidos no SQLite.

## Integração
- API IBGE: https://servicodados.ibge.gov.br/api/v1/localidades/estados/PE/municipios
- Backend: `GET /localizacoes`, `POST /localizacoes` e `GET /health`.

## Observação
O aplicativo usa o município selecionado na lista do IBGE como referência municipal e registra separadamente as coordenadas reais do GPS do aparelho. A geocodificação reversa do Expo Location é usada apenas para mostrar um endereço aproximado.
