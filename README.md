# CertManager
Sistema para acompanhar certificados, vencimentos e renovacoes. O projeto tem um frontend em React e uma API em Spring Boot.
## O que o sistema faz
- Cadastro, edicao e exclusao de certificados
- Busca por empresa ou CNPJ
- Filtros e ordenacao por status e vencimento
- Controle manual de inicio e cancelamento de renovacao
- Registro de novas datas de validade
- Atualizacao automatica dos status
- Cadastro e gerenciamento de usuarios
- Historico de mudancas de status
- Auditoria de cadastro, edicao, renovacao, status e exclusao de certificados
## Status dos certificados
- **Ativo:** certificado valido e fora da janela de renovacao
- **A renovar:** vencimento em ate 30 dias
- **Em renovacao:** renovacao iniciada manualmente
- **Vencido:** validade encerrada
Os status sao recalculados todos os dias as 8h e tambem quando a aplicacao inicia.
## Tecnologias
### Frontend
- React 19
- Vite
- React Router
- Axios
- Tailwind CSS
### Backend
- Java 21
- Spring Boot 3.5
- Spring Data JPA
- Spring Validation
- Flyway
- MySQL
- Lombok
- MapStruct
- SpringDoc OpenAPI
## Estrutura
```text
.
├── backend/   API REST, regras de negocio e banco de dados
└── frontend/  Interface web em React
```
## Requisitos
- Java 21
- Maven
- MySQL
- Node.js
- npm
## Configuracao do banco
Crie um banco MySQL chamado `cert_manager`:
```sql
CREATE DATABASE cert_manager;
```
Depois, crie o arquivo `backend/src/main/resources/application.properties` usando o exemplo abaixo:
```properties
spring.application.name=cert-manager
spring.datasource.url=jdbc:mysql://localhost:3306/cert_manager
spring.datasource.username=SEU_USUARIO
spring.datasource.password=SUA_SENHA
spring.datasource.driver-class-name=com.mysql.cj.jdbc.Driver
spring.jpa.hibernate.ddl-auto=none
spring.jpa.show-sql=true
spring.flyway.enabled=true
spring.flyway.locations=classpath:db/migration
spring.jpa.database-platform=org.hibernate.dialect.MySQLDialect
```
O Flyway cria as tabelas automaticamente na primeira execucao.
## Executando o projeto
### Iniciar com um clique no Windows
1. Inicie o servidor MariaDB/MySQL na porta 3306.
2. Execute `Iniciar CertManager.bat`.

O inicializador inicia o backend e o frontend em segundo plano, abre o sistema no navegador e evita iniciar uma segunda instancia quando os servicos ja estao ativos. O HeidiSQL e apenas um cliente; ele nao inicia o servidor do banco. Os logs tecnicos de inicializacao ficam em `%LOCALAPPDATA%\CertManager\run-logs`.

### Executar manualmente
### 1. Inicie o backend
```bash
cd backend
./mvnw spring-boot:run
```
No Windows:
```powershell
cd backend
.\mvnw.cmd spring-boot:run
```
A API ficara disponivel em `http://localhost:8080`.
### 2. Inicie o frontend
Em outro terminal:
```bash
cd frontend
npm install
npm run dev
```
O frontend ficara disponivel no endereco mostrado pelo Vite, normalmente `http://localhost:5173`.
O Vite encaminha as requisicoes de `/api` para `http://localhost:8080`.
## Documentacao da API
Com o backend em execucao, a documentacao interativa fica disponivel em:
```text
http://localhost:8080/swagger-ui/index.html
```
## Endpoints principais
| Metodo | Endpoint | Descricao |
|---|---|---|
| GET | `/certificates` | Lista os certificados |
| GET | `/certificates/{id}` | Busca um certificado |
| POST | `/certificates` | Cadastra um certificado |
| PATCH | `/certificates/{id}` | Atualiza um certificado |
| PATCH | `/certificates/{id}/status` | Inicia ou cancela uma renovacao |
| POST | `/certificates/{id}/renew` | Registra uma renovacao |
| DELETE | `/certificates/{id}` | Exclui um certificado |
| GET | `/audit-logs` | Lista as 500 atividades mais recentes dos certificados |
| GET | `/users` | Lista os usuarios |
| POST | `/users` | Cadastra um usuario |
| PATCH | `/users/{id}` | Atualiza um usuario |
| DELETE | `/users/{id}` | Exclui um usuario |
