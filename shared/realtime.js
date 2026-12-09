import { UUID_PATTERN as uuid } from './constants.js';
const channels = [
    'tracks',
    'playlists',
    'session'
];
/**
 * Un gestionnaire par application.
 *
 * La factory injectable sert uniquement à tester les
 * connexions, les reconnexions et les ACK tardifs sans
 * contacter le serveur.
 *
 * TODO : politique explicite AppState pour la veille.
 */
export function createEventRealtimeManager(socketFactory, validateEventId = true) {
    const connections = new Map();
    function notify(connection, channel, kind) {
        // Snapshot : un callback peut se désabonner.
        const listeners = [
            ...connection.subscriptions[channel]
        ];
        for (const subscription of listeners) {
            if (!connection.closed &&
                connection.subscriptions[channel].has(subscription)) {
                subscription[kind]();
            }
        }
    }
    function join(connection, channel) {
        if (connection.closed ||
            !connection.socket.connected ||
            connection.subscriptions[channel].size === 0) {
            return;
        }
        // Un ACK d'un ancien abonnement ou d'une ancienne
        // connexion ne doit jamais agir sur l'état actuel.
        const generation = ++connection.channelGeneration[channel];
        connection.socket.emit(`${channel}:join`, connection.eventId, (result) => {
            if (connection.closed ||
                generation !==
                    connection.channelGeneration[channel] ||
                !connection.socket.connected ||
                connection.subscriptions[channel].size === 0) {
                return;
            }
            if (!result?.ok) {
                console.warn('Abonnement temps réel refusé.');
                // Les permissions peuvent avoir changé :
                // la réponse HTTP doit faire foi.
                notify(connection, channel, 'onAccessChanged');
                return;
            }
            // ACK reçu : récupérer les modifications manquées
            // entre le premier GET et l'abonnement.
            notify(connection, channel, 'onChanged');
        });
    }
    function createConnection(token, eventId) {
        const socket = socketFactory(token);
        const connection = {
            socket,
            eventId,
            subscriptions: {
                tracks: new Set(),
                playlists: new Set(),
                session: new Set()
            },
            channelGeneration: {
                tracks: 0,
                playlists: 0,
                session: 0
            },
            closed: false
        };
        socket.on('connect', () => {
            if (connection.closed)
                return;
            for (const channel of channels) {
                if (connection.subscriptions[channel].size > 0) {
                    join(connection, channel);
                }
            }
        });
        socket.on('disconnect', () => {
            for (const channel of channels) {
                connection.channelGeneration[channel]++;
            }
        });
        for (const channel of channels) {
            socket.on(`${channel}:changed`, () => {
                notify(connection, channel, 'onChanged');
            });
        }
        socket.on('event:access-changed', (payload) => {
            if (connection.closed ||
                payload?.eventId !== connection.eventId) {
                return;
            }
            for (const channel of channels) {
                notify(connection, channel, 'onAccessChanged');
            }
        });
        socket.on('connect_error', () => {
            // Pas de JWT ni de données privées dans les logs.
            // La reconnexion automatique reste gérée par Socket.IO.
        });
        return connection;
    }
    function subscribe(token, eventId, channel, subscription) {
        if (validateEventId && (!token || !uuid.test(eventId))) {
            throw new Error('Abonnement temps réel invalide.');
        }
        if (!channels.includes(channel)) {
            throw new Error('Canal temps réel invalide.');
        }
        const key = JSON.stringify([token, eventId]);
        let connection = connections.get(key);
        const created = !connection;
        if (!connection) {
            connection = createConnection(token, eventId);
            connections.set(key, connection);
        }
        const current = connection;
        const listeners = current.subscriptions[channel];
        const firstSubscriber = listeners.size === 0;
        listeners.add(subscription);
        if (created) {
            current.socket.connect();
        }
        else if (firstSubscriber &&
            current.socket.connected) {
            join(current, channel);
        }
        else if (!firstSubscriber &&
            current.socket.connected) {
            // Un second écran abonné au même canal récupère
            // immédiatement la version actuelle par HTTP.
            subscription.onChanged();
        }
        let unsubscribed = false;
        return () => {
            if (unsubscribed)
                return;
            unsubscribed = true;
            listeners.delete(subscription);
            if (listeners.size === 0) {
                current.channelGeneration[channel]++;
                if (!current.closed &&
                    current.socket.connected) {
                    current.socket.emit(`${channel}:leave`, eventId);
                }
            }
            const remaining = channels.reduce((total, name) => total +
                current.subscriptions[name].size, 0);
            if (remaining === 0 &&
                !current.closed) {
                current.closed = true;
                for (const name of channels) {
                    current.channelGeneration[name]++;
                }
                current.socket.disconnect();
                connections.delete(key);
            }
        };
    }
    /**
     * Ferme immédiatement les connexions liées à un JWT.
     * Appelé lorsque la session change ou est révoquée.
     *
     */
    function closeToken(token) {
        for (const [key, connection] of connections) {
            const connectionToken = JSON.parse(key)[0];
            if (connectionToken !== token)
                continue;
            connection.closed = true;
            for (const channel of channels) {
                connection.channelGeneration[channel]++;
                connection.subscriptions[channel].clear();
            }
            connection.socket.disconnect();
            connections.delete(key);
        }
    }
    return { subscribe, closeToken };
}
export function createFriendsRealtimeManager(factory) {
    const connections = new Map();
    function subscribeAccount(token, event, listener) {
        if (!token.trim()) {
            throw new Error('Session requise.');
        }
        let connection = connections.get(token);
        if (!connection) {
            const socket = factory(token);
            connection = {
                socket,
                subscriptions: new Set()
            };
            connections.set(token, connection);
            const current = connection;
            function dispatch(selectedEvent, payload) {
                for (const item of [...current.subscriptions]) {
                    if (current.subscriptions.has(item) &&
                        (selectedEvent === null ||
                            item.event === selectedEvent)) {
                        item.listener(payload);
                    }
                }
            }
            // Rattrapage à chaque connexion ou reconnexion.
            socket.on('connect', () => dispatch(null));
            for (const name of [
                'friends:changed',
                'events:changed',
                'events:discovery-changed',
                'event:participants-changed'
            ]) {
                socket.on(name, payload => dispatch(name, payload));
            }
        }
        const current = connection;
        const subscription = {
            event,
            listener
        };
        const connected = current.socket.connected;
        current.subscriptions.add(subscription);
        if (current.subscriptions.size === 1 && !connected) {
            current.socket.connect();
        }
        else if (connected) {
            listener();
        }
        let removed = false;
        return () => {
            if (removed)
                return;
            removed = true;
            current.subscriptions.delete(subscription);
            if (current.subscriptions.size === 0) {
                current.socket.disconnect();
                if (connections.get(token) === current) {
                    connections.delete(token);
                }
            }
        };
    }
    function subscribeFriends(token, listener) {
        return subscribeAccount(token, 'friends:changed', listener);
    }
    function closeToken(token) {
        const connection = connections.get(token);
        if (!connection)
            return;
        connection.subscriptions.clear();
        connection.socket.disconnect();
        connections.delete(token);
    }
    return {
        subscribe: subscribeFriends,
        subscribeAccount,
        closeToken
    };
}
