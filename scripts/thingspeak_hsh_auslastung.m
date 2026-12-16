% HSH-Auslastung: Anteil der Zeit, in der die Holzschnitzelheizung in den letzten 6 Stunden
% gebrannt hat (0-100 %). ThingSpeak: Apps > MATLAB Analysis, dazu TimeControl stuendlich.
%
% Liest den Heizungs-Kanal (Kessel oben = Feld 1, Abgas = Feld 8) und schreibt das Ergebnis in
% Feld 1 des Wallbox-Kanals (172228, "HSH-Auslastung") - das Dashboard zeigt es als "Ø Auslastung".
%
% Ersetzt die alte Formel   mean(Abgas) - 1.1*min(Abgas) - 0.7*max(0, max-200)   (siehe README,
% Abschnitt "HSH-Auslastung"): Sie war ein Temperatur-Mass und kein Zeitanteil, wurde nach jedem
% Neustart der Heizung ~6 h lang durch den kalten Anlauf verfaelscht, fiel bei Dauerbetrieb gegen 0
% und war bei Fuehler-Lesefehlern (0.0, -127) unbrauchbar.
%
% Brennt = wie "Brennzeit" im Dashboard (Brennphasen v2, 11/2026): Beginn bei Abgas - Kessel oben ueber
% 30 K, Ende des Feuers am Ende des Abgas-Hochplateaus (letzter Wert hoechstens 15 K unter der Spitze des
% Zyklus) - das Auskuehlen des Abgases danach zaehlt nicht mehr. Neuer Zyklus auch ohne Abkuehlen unter
% Kessel + 20 K: Abgas mindestens 40 K unter die Spitze gefallen und danach wieder 30 K ueber das Tal
% gestiegen (bei Kaelte; vorher lief dann eine Phase stundenlang durch, Auslastung ~98 %) - nur wenn der
% Kessel im Tal nicht mehr steigt (hoechstens 0.5 K ueber dem Wert 5 min vorher; seit der Reinigung des
% Abgasfuehlers am 13.12.2026 folgt der Fuehler dem Flackern der Flamme). Spitze und "Feuer aus" aus dem
% Median der letzten 3 Abgaswerte. Zaehlt ab 60 s
% Dauer und 45 K Spitze; Phasen unter 5 min (Glutstoesse) ganz. Zeitgewichtet: Jede Messung gilt bis zur
% naechsten, hoechstens 3 min; fehlende Daten zaehlen als "nicht gebrannt".
%
% ACHTUNG: Die Schluessel (API Keys) gehoeren NICHT ins Repo (oeffentlich!) - hier nur Platzhalter,
% im ThingSpeak-Skript die echten Werte eintragen.

readChannelID  = 172428;
readAPIKey     = '<READ_API_KEY_HEIZUNG>';
writeChannelID = 172228;
writeAPIKey    = '<WRITE_API_KEY_WALLBOX>';

FENSTER_MIN = 360;     % Zeitfenster in Minuten (6 h, wie bisher 360 Punkte)
START_K     = 30;      % Abgas - Kessel ueber 30 K: Brennphase beginnt
ENDE_K      = 20;      % ... und endet spaetestens unter 20 K
AUS_K       = 15;      % Feuer aus: Abgas mehr als 15 K unter der Spitze des Zyklus
NEU_FALL_K  = 40;      % neuer Zyklus: Abgas mindestens 40 K unter die Spitze gefallen ...
NEU_STEIG_K = 30;      % ... und wieder 30 K ueber das Tal gestiegen
NEU_KESSEL_K = 0.5;    % ... nur wenn Kessel oben im Tal hoechstens so viel ueber dem Wert ...
NEU_KESSEL_S = 300;    % ... so viele Sekunden vorher liegt (Kessel steigt nicht mehr)
MAX_LUECKE_S = 180;    % laengste Zeit, die eine Messung gilt

%% Daten lesen: Zeitfenster statt "letzte 360 Eintraege" (die konnten Tage/Monate zurueckreichen)
[data, ts] = thingSpeakRead(readChannelID, 'Fields', [1 8], 'NumMinutes', FENSTER_MIN, 'ReadKey', readAPIKey);

%% Auslastung berechnen
if isempty(data)
    auslastung = 0;                     % Heizung sendet nicht (Sommer / aus)
else
    kessel = data(:,1);
    abgas  = data(:,2);
    % Fuehler-Lesefehler ausschliessen: 0.0 und -127 (Kessel), Abgasspitzen ueber 400 Grad
    ok = ~isnan(kessel) & ~isnan(abgas) & kessel > 0 & kessel < 150 & abgas > -100 & abgas < 400;
    kessel = kessel(ok);  abgas = abgas(ok);  ts = ts(ok);

    n = numel(kessel);
    phasen = zeros(0, 4);                 % je Phase: [Beginn, Ende, Feuer aus, groesstes Abgas - Kessel] (Indizes)
    an = false; s = 0; pk = 0; aus = 0; tal = 0; talA = 0; maxD = 0;
    for i = 1:n
        a = abgas(i); d = a - kessel(i);
        ag = median(abgas(max(1, i-2):i));          % geglaettet fuer Spitze und "Feuer aus"
        if ~an
            if d > START_K
                an = true; s = i; pk = ag; aus = i; tal = 0; maxD = d;
            end
        else
            maxD = max(maxD, d);
            if tal == 0
                if ag > pk, pk = ag; end
                if ag >= pk - AUS_K, aus = i; end
                if a <= pk - NEU_FALL_K, tal = i; talA = a; end
            elseif a < talA
                tal = i; talA = a;
            end
            ruhig = false;
            if tal > 0
                j = find(ts <= ts(tal) - seconds(NEU_KESSEL_S), 1, 'last');   % Kessel oben 5 min vor dem Tal
                ruhig = isempty(j) || kessel(tal) - kessel(j) <= NEU_KESSEL_K;
            end
            if tal > 0 && a >= talA + NEU_STEIG_K && d > START_K && ruhig     % neues Feuer ab dem Tal
                phasen(end+1, :) = [s tal aus maxD]; %#ok<AGROW>
                s = tal; pk = ag; aus = i; tal = 0; maxD = d;
            elseif d < ENDE_K
                phasen(end+1, :) = [s i aus maxD]; %#ok<AGROW>
                an = false;
            end
        end
    end
    if an
        phasen(end+1, :) = [s n aus maxD];
    end
    brennt = false(n, 1);                 % Messung i zaehlt fuer die Zeit bis zur naechsten Messung
    for p = 1:size(phasen, 1)
        ps = phasen(p, 1); pe = phasen(p, 2); pa = phasen(p, 3);
        span = seconds(ts(pe) - ts(ps));
        if span >= 60 && phasen(p, 4) >= 45
            if span >= 300
                bis = max(ps, pa - 1);        % Heizzyklus: bis Feuer aus
            else
                bis = max(ps, pe - 1);        % Glutstoss: ganz
            end
            brennt(ps:bis) = true;
        end
    end

    if numel(kessel) < 2
        auslastung = 0;
    else
        dauer = [seconds(diff(ts)); 60];          % Sekunden bis zur naechsten Messung
        dauer = min(dauer, MAX_LUECKE_S);
        auslastung = 100 * sum(dauer(brennt)) / (FENSTER_MIN * 60);
    end
end
auslastung = min(max(auslastung, 0), 100);
auslastung = round(auslastung, 1);
display(auslastung, 'Auslastung in %')

%% Schreiben (mit Wiederholung)
% ThingSpeak nimmt pro Kanal nur alle 15 s einen Wert an. In den Wallbox-Kanal schreibt aber auch der
% Arduino jede Minute - kollidiert das, wird der Wert abgelehnt (daher fehlte etwa jede vierte Stunde).
for versuch = 1:3
    try
        thingSpeakWrite(writeChannelID, auslastung, 'WriteKey', writeAPIKey);
        break
    catch err
        display(err.message, 'Schreiben fehlgeschlagen');
        pause(16);
    end
end
