.PHONY: help install dev start deploy deploy-and-start
.PHONY: db-up db-down db-reset db-logs
.PHONY: test test-watch lint lint-fix format format-check
.PHONY: update-ytdlp prod-start prod-stop prod-restart prod-status prod-logs clean

NPM := npm.cmd
COMPOSE := docker compose -f docker-compose.dev.yml

help:
	@echo Dostepne komendy:
	@echo   make install          - zainstaluj zaleznosci
	@echo   make dev              - uruchom MongoDB i bota w trybie dev
	@echo   make start            - uruchom bota
	@echo   make deploy           - zarejestruj komendy Discord
	@echo   make deploy-and-start - zarejestruj komendy i uruchom bota
	@echo   make db-up            - uruchom MongoDB
	@echo   make db-down          - zatrzymaj MongoDB
	@echo   make db-reset         - zatrzymaj i usun dane MongoDB
	@echo   make db-logs          - pokaz logi MongoDB
	@echo   make test             - uruchom testy
	@echo   make test-watch       - uruchom testy w trybie watch
	@echo   make lint             - sprawdz lint
	@echo   make lint-fix         - napraw lint
	@echo   make format           - sformatuj pliki
	@echo   make format-check     - sprawdz formatowanie
	@echo   make update-ytdlp     - zaktualizuj yt-dlp
	@echo   make prod-start       - uruchom bota przez PM2
	@echo   make prod-stop        - zatrzymaj bota w PM2
	@echo   make prod-restart     - restartuj bota w PM2
	@echo   make prod-status      - pokaz status PM2
	@echo   make prod-logs        - pokaz logi PM2

install:
	$(NPM) install

dev: db-up
	$(NPM) run dev

start:
	$(NPM) run start

deploy:
	$(NPM) run deploy

deploy-and-start: deploy
	$(NPM) run start

db-up:
	$(COMPOSE) up -d mongodb

db-down:
	$(COMPOSE) down

db-reset:
	$(COMPOSE) down -v

db-logs:
	$(COMPOSE) logs -f mongodb

test:
	$(NPM) run test

test-watch:
	$(NPM) run test:watch

lint:
	$(NPM) run lint

lint-fix:
	$(NPM) run lint:fix

format:
	$(NPM) run format

format-check:
	$(NPM) run format:check

update-ytdlp:
	$(NPM) run update-ytdlp

prod-start:
	pm2 start ecosystem.config.json --env production

prod-stop:
	pm2 stop maslo-bot

prod-restart:
	pm2 restart maslo-bot --env production

prod-status:
	pm2 status

prod-logs:
	pm2 logs maslo-bot

clean:
	$(COMPOSE) down -v
