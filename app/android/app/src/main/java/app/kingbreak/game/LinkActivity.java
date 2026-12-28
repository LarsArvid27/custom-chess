package app.kingbreak.game;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;

/** Gets the address that Google sign-in comes back to, and gives it to the game that is already open. */
public class LinkActivity extends Activity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Intent game = new Intent(Intent.ACTION_VIEW, getIntent().getData(), this, MainActivity.class);
        game.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        startActivity(game);
        finish();
    }
}
