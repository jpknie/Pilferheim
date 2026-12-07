#include <include/protocol/message.h>
#include <include/net/websocket.h>

#include <stdlib.h>
#include <string.h>

enum { MAX_MESSAGE_BYTES = 4096, MAX_PENDING_REPLIES = 32 };

struct websocket_session {
    char message[MAX_MESSAGE_BYTES];
    size_t message_length;
    char *replies[MAX_PENDING_REPLIES];
    size_t next_reply;
    size_t reply_count;
};

static int receive_message(struct lws *wsi, struct websocket_session *session,
                           const void *input, size_t length)
{
    if (lws_frame_is_binary(wsi) ||
        length > sizeof(session->message) - session->message_length) {
        return -1;
    }

    if (length != 0) {
        memcpy(session->message + session->message_length, input, length);
        session->message_length += length;
    }

    if (!lws_is_final_fragment(wsi) || lws_remaining_packet_payload(wsi) != 0) {
        return 0;
    }

    char *reply;
    message_result_t result = message_handle(session->message, session->message_length, &reply);
    session->message_length = 0;
    if (result == MESSAGE_INTERNAL_ERROR) {
        return -1;
    }
    if (reply == NULL) {
        return 0;
    }

    if (session->reply_count == MAX_PENDING_REPLIES) {
        free(reply);
        return -1;
    }

    size_t index = (session->next_reply + session->reply_count) % MAX_PENDING_REPLIES;
    session->replies[index] = reply;
    session->reply_count++;
    lws_callback_on_writable(wsi);
    return 0;
}

static int send_reply(struct lws *wsi, struct websocket_session *session)
{
    if (session->reply_count == 0) {
        return 0;
    }

    const char *reply = session->replies[session->next_reply];
    size_t length = strlen(reply);
    unsigned char *buffer = malloc(LWS_PRE + length);
    if (buffer == NULL) {
        return -1;
    }

    memcpy(buffer + LWS_PRE, reply, length);
    int written = lws_write(wsi, buffer + LWS_PRE, length, LWS_WRITE_TEXT);
    free(buffer);
    if (written < (int)length) {
        return -1;
    }

    free(session->replies[session->next_reply]);
    session->replies[session->next_reply] = NULL;
    session->next_reply = (session->next_reply + 1) % MAX_PENDING_REPLIES;
    session->reply_count--;
    if (session->reply_count != 0) {
        lws_callback_on_writable(wsi);
    }
    return 0;
}

static int websocket_callback(struct lws *wsi, enum lws_callback_reasons reason,
                              void *user, void *input, size_t length)
{
    switch (reason) {
    case LWS_CALLBACK_ESTABLISHED:
        lwsl_notice("WebSocket client connected\n");
        return 0;
    case LWS_CALLBACK_RECEIVE:
        return receive_message(wsi, user, input, length);
    case LWS_CALLBACK_SERVER_WRITEABLE:
        return send_reply(wsi, user);
    case LWS_CALLBACK_CLOSED: {
        struct websocket_session *session = user;
        for (size_t i = 0; i < MAX_PENDING_REPLIES; i++) {
            free(session->replies[i]);
        }
        lwsl_notice("WebSocket client disconnected\n");
        return 0;
    }
    default:
        return lws_callback_http_dummy(wsi, reason, user, input, length);
    }
}

const struct lws_protocols websocket_protocols[] = {
    {
        .name = "pilferheim",
        .callback = websocket_callback,
        .per_session_data_size = sizeof(struct websocket_session),
    },
    {0},
};
